import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './storefront.css';

// The page shell is header.nav, main, footer and the phone bar as children of <body> (the kit's layout and
// its scripts read them there), so the app mounts on the body itself.
createRoot(document.body).render(<App />);
