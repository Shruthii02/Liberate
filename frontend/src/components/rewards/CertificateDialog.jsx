import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material'
import { useDispatch, useSelector } from 'react-redux'
import { clearCertificate, fetchCertificate } from '../../store/rewardsSlice'
import { getBadgeMeta } from './badgeUtils'
import { useEffect } from 'react'

function CertificateDialog({ open, onClose, exportMode = false }) {
  const dispatch = useDispatch()
  const { certificate, certificateLoading, error } = useSelector((state) => state.rewards)

  useEffect(() => {
    if (open) {
      dispatch(fetchCertificate({ exportMode }))
    }
    return () => {
      if (!open) dispatch(clearCertificate())
    }
  }, [open, exportMode, dispatch])

  const handlePrint = () => {
    window.print()
  }

  const handleClose = () => {
    dispatch(clearCertificate())
    onClose()
  }

  const badge = getBadgeMeta(certificate?.badge)

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>Certificate of Excellence</DialogTitle>
      <DialogContent>
        {certificateLoading && (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <CircularProgress />
          </Box>
        )}

        {error && !certificateLoading && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {certificate && (
          <Box
            id="certificate-print-area"
            sx={{
              border: '3px double',
              borderColor: 'primary.main',
              borderRadius: 2,
              p: { xs: 3, md: 5 },
              textAlign: 'center',
              bgcolor: '#fafdf8',
              backgroundImage:
                'radial-gradient(circle at top right, rgba(46,125,50,0.08), transparent 40%)',
            }}
          >
            <Typography variant="overline" color="primary" sx={{ letterSpacing: 3, fontWeight: 700 }}>
              Liberate Food Sharing Platform
            </Typography>
            <Typography variant="h4" fontWeight={800} sx={{ mt: 1, mb: 2 }}>
              {certificate.title}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
              This is to certify that
            </Typography>
            <Typography variant="h3" color="primary.dark" fontWeight={800} sx={{ mb: 2 }}>
              {certificate.username}
            </Typography>
            <Typography variant="body1" sx={{ maxWidth: 480, mx: 'auto', mb: 3, lineHeight: 1.7 }}>
              {certificate.message}
            </Typography>
            <Typography variant="subtitle1" fontWeight={700} sx={{ color: badge.color }}>
              {badge.label} Verified Donor · {certificate.points_at_issue}+ reward points
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Issued on {certificate.issued_on}
            </Typography>
            <Typography variant="caption" color="text.disabled" display="block" sx={{ mt: 1 }}>
              Certificate ID: {certificate.certificate_code}
            </Typography>
            {!certificate.exportable && (
              <Alert severity="info" sx={{ mt: 3, textAlign: 'left' }}>
                Export unlocks at 100 reward points. You can view your certificate now.
              </Alert>
            )}
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose}>Close</Button>
        {certificate?.exportable && (
          <Button variant="contained" onClick={handlePrint}>
            Export / Print
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}

export default CertificateDialog
