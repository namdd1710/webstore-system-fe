import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#087e78', dark: '#075e59', light: '#d8f0eb' },
    secondary: { main: '#d65b40' },
    background: { default: '#f5f7f5', paper: '#ffffff' },
    text: { primary: '#172a32', secondary: '#63747a' },
    divider: '#e2e8e5',
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: 'Arial, Helvetica, sans-serif',
    h1: { fontWeight: 750, letterSpacing: 0, lineHeight: 1.08 },
    h2: { fontWeight: 700, letterSpacing: 0 },
    h3: { fontWeight: 700, letterSpacing: 0 },
    button: { fontWeight: 700, textTransform: 'none' },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 44, borderRadius: 8, paddingInline: 18 } },
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 8 } } },
    MuiTextField: { defaultProps: { fullWidth: true, size: 'small' } },
  },
});
