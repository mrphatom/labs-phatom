import { RouterProvider, useRouter } from './context/RouterContext';
import { SmoothScroll } from './components/SmoothScroll';
import { Preloader } from './components/Preloader';
import { PageTransition } from './components/PageTransition';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { ContactPage } from './pages/ContactPage';

function AppRoutes() {
  const { pathname } = useRouter();
  return pathname === '/contact' ? <ContactPage /> : <HomePage />;
}

export function App() {
  return (
    <RouterProvider>
      <SmoothScroll />
      <Preloader />
      <PageTransition>
        <CustomCursor />
        <AppRoutes />
      </PageTransition>
      <Navbar />
    </RouterProvider>
  );
}

export default App;
