import type { NextConfig } from 'next'

const config: NextConfig = {
  transpilePackages: ['@mbareos/types'],
  images: { formats: ['image/webp'] },
}

export default config
