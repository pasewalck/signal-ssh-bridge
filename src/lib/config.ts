import dotenv from 'dotenv'

dotenv.config()
export const KEY_PASSPHRASE = process.env.KEY_PASSPHRASE
export const SIGNAL_CLI_REST_API_URL = process.env.SIGNAL_CLI_REST_API_URL || ""
export const SIGNAL_CLI_REST_API_KEY = process.env.SIGNAL_CLI_REST_API_KEY || ""
export const SIGNAL_CLI_REST_API_NMB = process.env.SIGNAL_CLI_REST_API_NMB || ""
export const REGISTER_LOCK = process.env.REGISTER_LOCK || false
