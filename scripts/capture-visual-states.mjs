// Exercise the same navigation and seeded states as the per-app checks.
const scenarios = [
  'messages-redesign', 'twitter-redesign', 'instagram-redesign', 'weibo-redesign',
  'redbook-redesign', 'wallet', 'payment', 'shop', 'couple', 'health',
  'diary', 'inspect', 'reverse', 'offline', 'contacts-redesign'
]

for (const id of scenarios) {
  console.log('Capturing', id)
  await import('./check-' + id + '.mjs')
}
