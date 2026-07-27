export const BADGE_COLORS = {
  BRONZE: { label: 'Bronze', color: '#cd7f32', bg: 'rgba(205, 127, 50, 0.12)' },
  SILVER: { label: 'Silver', color: '#78909c', bg: 'rgba(120, 144, 156, 0.15)' },
  GOLD: { label: 'Gold', color: '#f9a825', bg: 'rgba(249, 168, 37, 0.15)' },
  PLATINUM: { label: 'Platinum', color: '#7c4dff', bg: 'rgba(124, 77, 255, 0.12)' },
}

export function getBadgeMeta(badge) {
  return BADGE_COLORS[badge] || { label: 'Unranked', color: '#9e9e9e', bg: 'rgba(158,158,158,0.12)' }
}
