import {
  Box,
  Button,
  Chip,
  CircularProgress,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium'
import { getBadgeMeta } from './badgeUtils'

function RewardsSummaryCard({ summary, loading, onOpenCertificate, onScrollToRewards }) {
  if (loading && !summary) {
    return (
      <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider', borderRadius: 3, textAlign: 'center' }}>
        <CircularProgress size={28} />
      </Paper>
    )
  }

  if (!summary || summary.role === 'RECEIVER') {
    return null
  }

  const badgeMeta = getBadgeMeta(summary.badge)
  const progressTarget = summary.thresholds?.platinum || 151
  const progress = Math.min(100, Math.round((summary.reward_points / progressTarget) * 100))

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 3,
        bgcolor: 'background.paper',
      }}
    >
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ sm: 'center' }}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: badgeMeta.bg,
              color: badgeMeta.color,
            }}
          >
            <EmojiEventsIcon fontSize="large" />
          </Box>
          <Box>
            <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1.5 }}>
              Reward Points
            </Typography>
            <Typography variant="h4" fontWeight={800} lineHeight={1.1}>
              {summary.reward_points}
            </Typography>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
              {summary.badge ? (
                <Chip
                  icon={<WorkspacePremiumIcon />}
                  label={`${badgeMeta.label} Verified Donor`}
                  size="small"
                  sx={{ bgcolor: badgeMeta.bg, color: badgeMeta.color, fontWeight: 700 }}
                />
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Earn 50 points for Bronze badge
                </Typography>
              )}
            </Stack>
          </Box>
        </Stack>

        <Stack spacing={1} sx={{ minWidth: { sm: 220 } }}>
          {summary.next_badge && (
            <Typography variant="caption" color="text.secondary">
              {summary.points_to_next_badge} pts to {getBadgeMeta(summary.next_badge).label}
            </Typography>
          )}
          <LinearProgress
            variant="determinate"
            value={progress}
            sx={{ height: 8, borderRadius: 4 }}
          />
          <Stack direction="row" spacing={1}>
            {summary.certificate_unlocked && (
              <Button
                size="small"
                variant={summary.certificate_exportable ? 'contained' : 'outlined'}
                onClick={onOpenCertificate}
              >
                {summary.certificate_exportable ? 'Export Certificate' : 'View Certificate'}
              </Button>
            )}
            {onScrollToRewards && (
              <Button size="small" onClick={onScrollToRewards}>
                Details
              </Button>
            )}
          </Stack>
        </Stack>
      </Stack>
    </Paper>
  )
}

export default RewardsSummaryCard
