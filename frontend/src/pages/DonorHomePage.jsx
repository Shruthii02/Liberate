import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Tab,
  Tabs,
  Toolbar,
  Typography,
} from '@mui/material'
import RestaurantIcon from '@mui/icons-material/Restaurant'
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline'
import ListAltIcon from '@mui/icons-material/ListAlt'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import DonorHero from '../components/donor/DonorHero'
import DonorStats from '../components/donor/DonorStats'
import DonorAboutSection from '../components/donor/DonorAboutSection'
import FoodListingForm from '../components/donor/FoodListingForm'
import MyListingsTable from '../components/donor/MyListingsTable'
import RewardsSummaryCard from '../components/rewards/RewardsSummaryCard'
import MonthlyLeaderboard from '../components/rewards/MonthlyLeaderboard'
import CertificateDialog from '../components/rewards/CertificateDialog'
import PlatinumPosterCard from '../components/rewards/PlatinumPosterCard'
import { logoutUser } from '../store/authSlice'
import { clearFoodMessages, fetchMyEvents } from '../store/foodSlice'
import {
  fetchLeaderboard,
  fetchMyRewards,
  fetchPlatinumPoster,
} from '../store/rewardsSlice'
import { IMAGES } from '../constants/images'
import { getBadgeMeta } from '../components/rewards/badgeUtils'

function DonorHomePage() {
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const { events, listings, loading, error, successMessage } = useSelector((state) => state.food)
  const {
    summary,
    leaderboard,
    poster,
    loading: rewardsLoading,
    leaderboardLoading,
    posterLoading,
  } = useSelector((state) => state.rewards)
  const [tab, setTab] = useState(0)
  const [certOpen, setCertOpen] = useState(false)

  useEffect(() => {
    dispatch(fetchMyEvents())
    dispatch(fetchMyRewards())
    dispatch(fetchLeaderboard())
    dispatch(fetchPlatinumPoster())
  }, [dispatch])

  useEffect(() => {
    if (successMessage) {
      setTab(1)
      dispatch(fetchMyRewards())
      dispatch(fetchLeaderboard())
      dispatch(fetchPlatinumPoster())
      document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [successMessage, dispatch])

  const handleLogout = () => {
    dispatch(logoutUser())
  }

  const scrollToAbout = () => {
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })
  }

  const scrollToDashboard = () => {
    document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth' })
  }

  const scrollToRewards = () => {
    document.getElementById('rewards')?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleTabChange = (_, value) => {
    dispatch(clearFoodMessages())
    setTab(value)
    if (value === 1) {
      dispatch(fetchMyEvents())
    }
  }

  const badgeMeta = getBadgeMeta(summary?.badge)

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: 'primary.dark' }}>
        <Toolbar>
          <RestaurantIcon sx={{ mr: 1 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 700 }}>
            Liberate
          </Typography>
          <Button color="inherit" onClick={scrollToAbout} sx={{ mr: 1, display: { xs: 'none', sm: 'inline-flex' } }}>
            About
          </Button>
          <Button color="inherit" onClick={scrollToDashboard} sx={{ mr: 1, display: { xs: 'none', sm: 'inline-flex' } }}>
            Events
          </Button>
          <Button color="inherit" onClick={scrollToRewards} sx={{ mr: 2, display: { xs: 'none', md: 'inline-flex' } }}>
            Rewards
          </Button>
          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mr: 2 }}>
            <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main', fontSize: 14 }}>
              {user?.username?.charAt(0)?.toUpperCase() || 'D'}
            </Avatar>
            <Box sx={{ display: { xs: 'none', md: 'block' } }}>
              <Typography variant="body2">{user?.username}</Typography>
              {summary?.badge && (
                <Chip
                  size="small"
                  label={badgeMeta.label}
                  sx={{ height: 18, fontSize: '0.65rem', bgcolor: badgeMeta.bg, color: badgeMeta.color }}
                />
              )}
            </Box>
          </Stack>
          <Button variant="outlined" color="inherit" onClick={handleLogout} size="small">
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <DonorHero
        username={user?.username}
        onLearnMore={scrollToAbout}
        onGetStarted={scrollToDashboard}
      />

      <DonorAboutSection role="DONOR" onGetStarted={scrollToDashboard} />

      <Divider />

      <Box
        id="dashboard"
        component="section"
        sx={{
          position: 'relative',
          py: { xs: 5, md: 7 },
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: 0,
            backgroundImage: `linear-gradient(rgba(244, 247, 244, 0.95), rgba(244, 247, 244, 0.98)), url(${IMAGES.pageBg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            zIndex: 0,
          },
        }}
      >
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Box sx={{ mb: 3 }}>
            <RewardsSummaryCard
              summary={summary}
              loading={rewardsLoading}
              onOpenCertificate={() => setCertOpen(true)}
              onScrollToRewards={scrollToRewards}
            />
          </Box>

          {poster?.unlocked && (
            <Box sx={{ mb: 3 }}>
              <PlatinumPosterCard poster={poster} loading={posterLoading} />
            </Box>
          )}

          <Box sx={{ mb: 4, textAlign: { xs: 'left', md: 'center' } }}>
            <Typography variant="overline" color="primary" sx={{ letterSpacing: 2, fontWeight: 700 }}>
              Your Workspace
            </Typography>
            <Typography variant="h4" fontWeight={800} gutterBottom sx={{ mt: 0.5 }}>
              Register & Manage Food Events
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 560, mx: { md: 'auto' } }}>
              Earn +1 reward coin per event created, and +5 when a listing is fully claimed.
            </Typography>
          </Box>

          <DonorStats listings={events.length ? events : listings} />

          {error && !loading && (
            <Alert severity="error" sx={{ mb: 3 }} onClose={() => dispatch(clearFoodMessages())}>
              {error}
            </Alert>
          )}
          {successMessage && (
            <Alert severity="success" sx={{ mb: 3 }} onClose={() => dispatch(clearFoodMessages())}>
              {successMessage}
            </Alert>
          )}

          <Paper elevation={2} sx={{ borderRadius: 3, overflow: 'hidden' }}>
            <Tabs
              value={tab}
              onChange={handleTabChange}
              variant="fullWidth"
              sx={{
                bgcolor: 'grey.50',
                borderBottom: 1,
                borderColor: 'divider',
                '& .MuiTab-root': {
                  py: 2,
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  gap: 1,
                },
              }}
            >
              <Tab icon={<AddCircleOutlineIcon />} iconPosition="start" label="Register Event" />
              <Tab
                icon={<ListAltIcon />}
                iconPosition="start"
                label={`My Events (${(events.length ? events : listings).length})`}
              />
            </Tabs>

            <Box sx={{ p: { xs: 2, md: 3 } }}>
              {tab === 0 ? (
                <FoodListingForm embedded />
              ) : (
                <MyListingsTable listings={events.length ? events : listings} loading={loading} embedded />
              )}
            </Box>
          </Paper>
        </Container>
      </Box>

      <Box id="rewards" component="section" sx={{ py: { xs: 5, md: 7 }, bgcolor: 'background.paper' }}>
        <Container maxWidth="lg">
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 3 }}>
            <EmojiEventsIcon color="primary" />
            <Box>
              <Typography variant="h4" fontWeight={800}>
                Rewards & Rankings
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Bronze (50) · Silver (100) · Gold (150) · Platinum (151+)
              </Typography>
            </Box>
          </Stack>

          {summary?.recent_transactions?.length > 0 && (
            <Paper elevation={0} sx={{ p: 2.5, mb: 3, border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Recent Reward Activity
              </Typography>
              <Stack spacing={1}>
                {summary.recent_transactions.slice(0, 5).map((tx) => (
                  <Stack key={tx.id} direction="row" justifyContent="space-between">
                    <Typography variant="body2">{tx.note || tx.reason}</Typography>
                    <Typography variant="body2" fontWeight={700} color="primary.main">
                      +{tx.points}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          )}

          <MonthlyLeaderboard leaderboard={leaderboard} loading={leaderboardLoading} />
        </Container>
      </Box>

      <Box
        component="footer"
        sx={{
          py: 3.5,
          textAlign: 'center',
          bgcolor: 'primary.dark',
          color: 'white',
        }}
      >
        <Typography variant="body2" sx={{ opacity: 0.85 }}>
          © {new Date().getFullYear()} Liberate — Connecting donors with receivers to reduce food waste.
        </Typography>
      </Box>

      <CertificateDialog
        open={certOpen}
        onClose={() => setCertOpen(false)}
        exportMode={Boolean(summary?.certificate_exportable)}
      />
    </Box>
  )
}

export default DonorHomePage
