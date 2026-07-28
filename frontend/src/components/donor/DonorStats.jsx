import Grid from '@mui/material/Grid2'
import { Box, Paper, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import EventIcon from '@mui/icons-material/Event'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import RestaurantIcon from '@mui/icons-material/Restaurant'
import AccessTimeIcon from '@mui/icons-material/AccessTime'
import dayjs from 'dayjs'

function StatCard({ icon, label, value, color }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        height: '100%',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: (theme) => alpha(theme.palette[color]?.main || theme.palette.primary.main, 0.12),
          color: `${color}.main`,
        }}
      >
        {icon}
      </Box>
      <Box>
        <Typography variant="h5" fontWeight={700}>
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
      </Box>
    </Paper>
  )
}

function DonorStats({ listings: events }) {
  const total = events.length
  const available = events.filter((e) => e.status === 'AVAILABLE').length
  const foodItems = events.reduce(
    (sum, e) => sum + (e.food_items?.length || e.food_items_count || 0),
    0
  )
  const expiringSoon = events.filter((e) => {
    if (e.status !== 'AVAILABLE') return false
    const hoursLeft = dayjs(e.expires_at).diff(dayjs(), 'hour')
    return hoursLeft >= 0 && hoursLeft <= 24
  }).length

  return (
    <Grid container spacing={2} sx={{ mb: 4 }}>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <StatCard icon={<EventIcon />} label="Total Events" value={total} color="primary" />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <StatCard icon={<CheckCircleOutlineIcon />} label="Available" value={available} color="success" />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <StatCard icon={<RestaurantIcon />} label="Food Items" value={foodItems} color="warning" />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <StatCard icon={<AccessTimeIcon />} label="Expiring in 24h" value={expiringSoon} color="info" />
      </Grid>
    </Grid>
  )
}

export default DonorStats
