import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material'
import ShareIcon from '@mui/icons-material/Share'
import ContentCopyIcon from '@mui/icons-material/ContentCopy'

function PlatinumPosterCard({ poster, loading }) {
  const [copied, setCopied] = useState(false)

  if (loading) {
    return (
      <Paper sx={{ p: 3, textAlign: 'center', borderRadius: 3 }}>
        <CircularProgress size={24} />
      </Paper>
    )
  }

  if (!poster?.unlocked) {
    return null
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(poster.share_text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: poster.headline,
          text: poster.share_text,
          url: poster.share_url,
        })
        return
      } catch {
        // fall through to copy
      }
    }
    handleCopy()
  }

  return (
    <>
      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          overflow: 'hidden',
          border: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box
          sx={{
            background: poster.colors?.background || 'linear-gradient(135deg, #0d1b2a, #1b4332)',
            color: poster.colors?.text || '#fff',
            p: { xs: 3, md: 4 },
            textAlign: 'center',
            minHeight: 220,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 1,
          }}
        >
          <Typography variant="overline" sx={{ letterSpacing: 3, opacity: 0.85 }}>
            {poster.tagline}
          </Typography>
          <Typography variant="h4" fontWeight={800} sx={{ color: poster.colors?.accent || '#ffd700' }}>
            {poster.headline}
          </Typography>
          <Typography variant="h6" fontWeight={600}>
            {poster.username}
          </Typography>
          <Typography variant="body1" sx={{ opacity: 0.9 }}>
            {poster.reward_points} reward points · Platinum Verified Donor
          </Typography>
          <Typography variant="caption" sx={{ opacity: 0.7, mt: 1 }}>
            {poster.month_label}
          </Typography>
        </Box>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ p: 2 }}>
          <Alert severity="success" sx={{ flexGrow: 1, py: 0 }}>
            Platinum exclusive — share your impact on social media
          </Alert>
          <Button variant="outlined" startIcon={<ContentCopyIcon />} onClick={handleCopy}>
            Copy text
          </Button>
          <Button variant="contained" startIcon={<ShareIcon />} onClick={handleShare}>
            Share
          </Button>
        </Stack>
      </Paper>

      <Snackbar
        open={copied}
        autoHideDuration={2500}
        onClose={() => setCopied(false)}
        message="Share text copied to clipboard"
      />
    </>
  )
}

export default PlatinumPosterCard
