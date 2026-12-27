import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'

/**
 * SHA-256 of the lowercased email of each account that is offered vs computer. This repository and
 * the built site are public, so never write the addresses themselves here. To add an account:
 * `printf %s name@example.com | sha256sum`
 */
const VS_COMPUTER_EMAIL_HASHES = [
  'ef063a1c237827592ccb9a947bbeb100b08f7b59d8ac02c8ba0c830637d76391',
  '8ce83283633af33a5e4136b4618b5bfb818a8dd5d93b6730978c7734f1b6de5c',
  'dda8b5ee34ff542a8d70d7cb4033c5bd400c6c73e99b4f4bfdb2ffcc465c0afa'
]

/** Whether the account with this email is offered vs computer. */
export const canPlayVsComputer = (email?: string | null) =>
  !!email && VS_COMPUTER_EMAIL_HASHES.includes(bytesToHex(sha256(utf8ToBytes(email.toLowerCase()))))
