// node:crypto 的浏览器实现。
// 后端 auth.js 只用到 4 个能力：randomBytes / scryptSync / timingSafeEqual / createHash('sha256')。
// 参数必须与 Node 默认值一致，否则浏览器算出来的哈希对不上数据库里已有的密码：
//   Node crypto.scryptSync(pwd, salt, keylen) 默认 N=16384, r=8, p=1。
import { Buffer } from 'buffer'
import { scrypt as nobleScrypt } from '@noble/hashes/scrypt'
import { sha256 as nobleSha256 } from '@noble/hashes/sha256'

const SCRYPT_OPTS = { N: 16384, r: 8, p: 1 }

function toBytes(v) {
  if (v instanceof Uint8Array) return v
  return new TextEncoder().encode(String(v))
}

export function randomBytes(n) {
  const u = new Uint8Array(n)
  crypto.getRandomValues(u)
  return Buffer.from(u)
}

export function scryptSync(password, salt, keylen) {
  const out = nobleScrypt(toBytes(password), toBytes(salt), { ...SCRYPT_OPTS, dkLen: keylen })
  return Buffer.from(out)
}

export function scryptAsync(password, salt, keylen) {
  return Promise.resolve(scryptSync(password, salt, keylen))
}

export function timingSafeEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

function makeHash() {
  const parts = []
  return {
    update(chunk) {
      parts.push(toBytes(chunk))
      return this
    },
    digest(enc) {
      const total = new Uint8Array(parts.reduce((s, p) => s + p.length, 0))
      let o = 0
      for (const p of parts) {
        total.set(p, o)
        o += p.length
      }
      const d = nobleSha256(total)
      return enc === 'hex' ? Buffer.from(d).toString('hex') : Buffer.from(d)
    },
  }
}

export function createHash(alg) {
  if (String(alg).toLowerCase() !== 'sha256') throw new Error('离线版只实现 sha256')
  return makeHash()
}

export default { randomBytes, scryptSync, scryptAsync, timingSafeEqual, createHash }
