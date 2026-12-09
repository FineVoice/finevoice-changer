// 所有服务地址的唯一出处；默认值为线上地址，可用 .env（MAIN_VITE_*）覆盖
const env = import.meta.env
export const OAUTH_CLIENT_ID = env.MAIN_VITE_OAUTH_CLIENT_ID || 'finevoice-changer-desktop'
export const OAUTH_SITE = env.MAIN_VITE_OAUTH_SITE || 'https://finevoice.ai'
export const SFX_API_URL = env.MAIN_VITE_SFX_API_URL || 'https://apis.finevoice.ai'
export const SPEAKER_API_URL =
  env.MAIN_VITE_SPEAKER_API_URL || 'https://agent.finevoice.io/v1/api/render/speaker'
