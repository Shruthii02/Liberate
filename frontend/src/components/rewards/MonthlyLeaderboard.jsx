import {
  Box,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import LeaderboardIcon from '@mui/icons-material/Leaderboard'
import { getBadgeMeta } from './badgeUtils'

function MonthlyLeaderboard({ leaderboard, loading }) {
  if (loading && !leaderboard) {
    return (
      <Paper elevation={0} sx={{ p: 4, textAlign: 'center', borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
        <CircularProgress size={28} />
      </Paper>
    )
  }

  const leaders = leaderboard?.leaders || []

  return (
    <Paper
      id="rewards-leaderboard"
      elevation={0}
      sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}
    >
      <Box sx={{ p: 2.5, bgcolor: 'grey.50', borderBottom: 1, borderColor: 'divider' }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <LeaderboardIcon color="primary" />
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Top Food Savers
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Monthly ranking · {leaderboard?.month_label || 'This month'}
            </Typography>
          </Box>
        </Stack>
      </Box>

      {!leaders.length ? (
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Typography color="text.secondary">
            No reward activity this month yet. Create or complete food events to climb the ranks!
          </Typography>
        </Box>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Rank</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Donor</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>This Month</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Total</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Badge</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {leaders.map((row) => {
                const badge = getBadgeMeta(row.badge)
                return (
                  <TableRow key={row.user_id} hover>
                    <TableCell>
                      <Typography fontWeight={700} color={row.rank <= 3 ? 'primary.main' : 'text.primary'}>
                        #{row.rank}
                      </Typography>
                    </TableCell>
                    <TableCell>{row.username}</TableCell>
                    <TableCell>{row.monthly_points} pts</TableCell>
                    <TableCell>{row.total_points} pts</TableCell>
                    <TableCell>
                      {row.badge ? (
                        <Chip
                          label={badge.label}
                          size="small"
                          sx={{ bgcolor: badge.bg, color: badge.color, fontWeight: 700 }}
                        />
                      ) : (
                        '—'
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  )
}

export default MonthlyLeaderboard
