import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './supabaseClient';

// Import Halaman & Komponen
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Ingredients from './pages/Ingredients';
import AddNewMenu from './pages/AddNewMenu';
import ManageRecipeDetail from './pages/ManageRecipeDetail';
import Login from './pages/Login';

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Cek sesi saat awal dimuat
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Pantau perubahan status login/logout
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#1a1a1a', color: '#d4af37' }}>Loading ResepKuPro...</div>;
  }

  return (
    <Router>
      <div style={{ display: 'flex' }}>
        {/* Sidebar hanya muncul jika user sudah login */}
        {session && <Sidebar />}

        <div style={{ flex: 1 }}>
          <Routes>
            {/* JIKA BELUM LOGIN: Semua jalan arahkan ke /login */}
            {!session ? (
              <>
                <Route path="/login" element={<Login />} />
                <Route path="*" element={<Navigate to="/login" />} />
              </>
            ) : (
              /* JIKA SUDAH LOGIN: Dashboard adalah halaman utama (/) */
              <>
                <Route path="/" element={<Dashboard />} />
                <Route path="/ingredients" element={<Ingredients />} />
                
                {/* Sesuai dengan error log Anda, kita gunakan path "/add-menu" 
                  agar sinkron dengan link yang ada di Sidebar atau navigasi Anda.
                */}
                <Route path="/add-menu" element={<AddNewMenu />} />
                <Route path="/add-new-menu" element={<AddNewMenu />} />

                {/* Halaman Manage Recipe Detail */}
                <Route path="/manage-recipe" element={<ManageRecipeDetail />} />
                
                {/* Arahkan ke / jika user mencoba akses /login padahal sudah login */}
                <Route path="/login" element={<Navigate to="/" />} />
                
                {/* Tangani jika user mengetik alamat yang salah saat login */}
                <Route path="*" element={<Navigate to="/" />} />
              </>
            )}
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;