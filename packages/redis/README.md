# @mbareos/redis

A shared Redis client wrapper for MbareOS. This package provides a centralized way to configure and access Redis across different microservices.

## Installation

\`\`\`bash
pnpm add @mbareos/redis
\`\`\`

## Usage

\`\`\`typescript
import redis from '@mbareos/redis'

await redis.set('key', 'value')
const val = await redis.get('key')
\`\`\`
