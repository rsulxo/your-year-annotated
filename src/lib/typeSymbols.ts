/** Which symbol each reader type carries. */
const BY_TYPE: Record<string, string> = {
  'The Escapist': 'moon',
  'The Futurist': 'planet',
  'The Hopeless Romantic': 'heart',
  'The Armchair Detective': 'magnifier',
  'The Night Owl': 'owl',
  'The Time Traveller': 'hourglass',
  'The Old Soul': 'candle',
  'The People Watcher': 'spectacles',
  'The Curious Mind': 'key',
  'The Self-Improver': 'sprout',
  'The Young at Heart': 'kite',
  'The Seeker': 'compass',
  'The Omnivore': 'books',
  'The Uncatalogued': 'question',
  'The Speed Demon': 'bolt',
  'The Binger': 'tower',
  'The Chunky Book Champion': 'tome',
  'The Generous Critic': 'star',
  'The Tough Crowd': 'scales',
  'The Steady Turner': 'sun',
}

export const symbolFor = (typeName: string) => BY_TYPE[typeName] ?? 'star'
