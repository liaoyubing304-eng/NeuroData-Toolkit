using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Web.Script.Serialization;

public class StudyCard {
    public string Kind = "", Title = "", Id = "";
    public Dictionary<string, string> Fields = new Dictionary<string, string>();
    public List<string[]> Orders = new List<string[]>();
}

// Format "NCARD01\n" + 32 salt + 16 IV + AES-256-CBC-PKCS7(UTF8 JSON) + 32 HMAC.
// V1 fixes KDF parameters; the tag covers every byte before the tag.
// No patient information, titles, filenames or thumbnails appear in the header.
public static class CardStore {
    private static readonly byte[] Magic = Encoding.ASCII.GetBytes("NCARD01\n");
    private static readonly Encoding Utf8 = new UTF8Encoding(false, true);
    private const int SaltSize = 32, BlockSize = 16, TagSize = 32, HeaderSize = 8 + SaltSize + BlockSize;
    private const int Limit = 32 * 1024 * 1024, Iterations = 600000;
    private const string Broken = "密码错误，或学习卡文件已损坏。请检查密码或打开备份。";

    private static JavaScriptSerializer Json() {
        return new JavaScriptSerializer { MaxJsonLength = Limit, RecursionLimit = 32 };
    }

    private static void CheckPassword(string password) {
        int count = 0;
        if (password != null) foreach (char ch in password) if (!char.IsLowSurrogate(ch)) count++;
        if (count < 10 || string.IsNullOrWhiteSpace(password))
            throw new ArgumentException("请输入至少 10 个字符的密码，不能全部为空白。");
    }

    private static void Validate(List<StudyCard> cards) {
        if (cards == null) throw new InvalidDataException("没有可保存的学习卡列表。");
        HashSet<Guid> ids = new HashSet<Guid>();
        foreach (StudyCard c in cards) {
            Guid id;
            if (c == null || (c.Kind != "case" && c.Kind != "drug" && c.Kind != "disease") ||
                !Guid.TryParse(c.Id, out id) || id == Guid.Empty || !ids.Add(id) ||
                c.Title == null || c.Fields == null || c.Orders == null)
                throw new InvalidDataException("学习卡格式错误或编号重复。请检查卡片后重试。");
            foreach (string[] row in c.Orders)
                if (row == null || row.Length != 11)
                    throw new InvalidDataException("医嘱记录应包含 11 列。请检查后重试。");
        }
    }

    private static void Clear(byte[] v) {
        if (v != null) Array.Clear(v, 0, v.Length);
    }

    // 32-byte PBKDF2 master. Domain separation derives independent subkeys.
    private static void Derive(string password, byte[] salt, out byte[] enc, out byte[] mac) {
        byte[] pw = Utf8.GetBytes(password), master = null;
        try {
            using (Rfc2898DeriveBytes kdf = new Rfc2898DeriveBytes(pw, salt, Iterations, HashAlgorithmName.SHA256))
                master = kdf.GetBytes(32);
            using (HMACSHA256 prf = new HMACSHA256(master)) {
                enc = prf.ComputeHash(Encoding.ASCII.GetBytes("NCARD01/AES-256-CBC"));
                mac = prf.ComputeHash(Encoding.ASCII.GetBytes("NCARD01/HMAC-SHA256"));
            }
        } finally { Clear(master); Clear(pw); }
    }

    private static byte[] Transform(byte[] input, int start, int count, byte[] key, byte[] iv, bool encrypt) {
        using (Aes aes = Aes.Create()) {
            aes.KeySize = 256;
            aes.Mode = CipherMode.CBC;
            aes.Padding = PaddingMode.PKCS7;
            using (ICryptoTransform op = encrypt ? aes.CreateEncryptor(key, iv) : aes.CreateDecryptor(key, iv))
                return op.TransformFinalBlock(input, start, count);
        }
    }

    // Temporary file is encrypted, on the same volume, with a random unrelated name.
    // Never delete the existing file or fall back to truncating it in place.
    private static void Commit(string path, byte[] bytes) {
        string full = Path.GetFullPath(path);
        string temp = Path.Combine(Path.GetDirectoryName(full), "." + Guid.NewGuid().ToString("N") + ".tmp");
        bool owned = false;
        try {
            using (FileStream stream = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None,
                       65536, FileOptions.WriteThrough)) {
                owned = true;
                stream.Write(bytes, 0, bytes.Length);
                stream.Flush(true);
            }
            if (File.Exists(full)) File.Replace(temp, full, null);
            else File.Move(temp, full);
            owned = false;
        } finally {
            if (owned) {
                try { File.Delete(temp); }
                catch (IOException) {}
                catch (UnauthorizedAccessException) {}
            }
        }
    }

    public static void Save(string path, string password, List<StudyCard> cards) {
        CheckPassword(password);
        Validate(cards);
        byte[] salt = new byte[SaltSize], iv = new byte[BlockSize];
        byte[] clear = null, enc = null, mac = null;
        try {
            using (RandomNumberGenerator rng = RandomNumberGenerator.Create()) {
                rng.GetBytes(salt); rng.GetBytes(iv);
            }
            clear = Utf8.GetBytes(Json().Serialize(cards));
            if (clear.Length > Limit - HeaderSize - BlockSize - TagSize)
                throw new InvalidDataException("学习卡数据过大，请分库存储（每库上限 32 MB）。");
            Derive(password, salt, out enc, out mac);
            byte[] cipher = Transform(clear, 0, clear.Length, enc, iv, true);
            byte[] payload = new byte[HeaderSize + cipher.Length + TagSize];
            Magic.CopyTo(payload, 0); salt.CopyTo(payload, Magic.Length);
            iv.CopyTo(payload, Magic.Length + SaltSize); cipher.CopyTo(payload, HeaderSize);
            using (HMACSHA256 h = new HMACSHA256(mac))
                h.ComputeHash(payload, 0, payload.Length - TagSize).CopyTo(payload, payload.Length - TagSize);
            Commit(path, payload);
        } finally { Clear(clear); Clear(enc); Clear(mac); }
    }

    public static List<StudyCard> Load(string path, string password) {
        CheckPassword(password);
        byte[] payload;
        using (FileStream f = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read)) {
            long size = f.Length;
            if (size > Limit || size < HeaderSize + BlockSize + TagSize ||
                (size - HeaderSize - TagSize) % BlockSize != 0) throw new InvalidDataException(Broken);
            payload = new byte[(int)size];
            int offset = 0;
            while (offset < payload.Length) {
                int read = f.Read(payload, offset, payload.Length - offset);
                if (read <= 0) throw new InvalidDataException(Broken);
                offset += read;
            }
        }
        for (int i = 0; i < Magic.Length; i++)
            if (payload[i] != Magic[i]) throw new InvalidDataException("文件头损坏，或不支持此格式的学习卡。");
        byte[] salt = new byte[SaltSize], iv = new byte[BlockSize];
        Buffer.BlockCopy(payload, Magic.Length, salt, 0, salt.Length);
        Buffer.BlockCopy(payload, Magic.Length + SaltSize, iv, 0, iv.Length);
        byte[] clear = null, enc = null, mac = null;
        try {
            Derive(password, salt, out enc, out mac);
            int tagStart = payload.Length - TagSize;
            byte[] expected;
            using (HMACSHA256 h = new HMACSHA256(mac)) expected = h.ComputeHash(payload, 0, tagStart);
            int different = 0;
            for (int i = 0; i < TagSize; i++) different |= expected[i] ^ payload[tagStart + i];
            if (different != 0) throw new InvalidDataException(Broken);
            clear = Transform(payload, HeaderSize, tagStart - HeaderSize, enc, iv, false);
            List<StudyCard> cards = Json().Deserialize<List<StudyCard>>(Utf8.GetString(clear));
            Validate(cards);
            return cards;
        } catch (CryptographicException) { throw new InvalidDataException(Broken); }
          catch (ArgumentException) { throw new InvalidDataException(Broken); }
          catch (InvalidOperationException) { throw new InvalidDataException(Broken); }
          finally { Clear(clear); Clear(enc); Clear(mac); }
    }
}

