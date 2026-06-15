import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient'; // Menghubungkan ke API yang baru kita buat

function Dashboard() {
  const [userName, setUserName] = useState('Arifin'); // Nama default sebelum data masuk

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        // Ambil sesi login pengguna saat ini
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session) {
          // Ambil nama lengkap dari tabel profiles berdasarkan ID user
          const { data, error } = await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', session.user.id)
            .maybeSingle();

          if (data && data.full_name) {
            setUserName(data.full_name);
          }
        }
      } catch (error) {
        console.error("Koneksi API Gagal:", error);
      }
    };

    fetchProfile();
  }, []);

  return (
    <div style={containerStyle}>
      <div style={welcomeCardStyle}>
        <h1 style={greetingStyle}>Welcome Back, Chef {userName}</h1>
        
        <p style={descriptionStyle}>
          Welcome to <b>ResepKuPro</b>, your all-in-one professional culinary management ecosystem. 
          Designed specifically for modern chefs and restaurateurs, this platform serves as the central 
          intelligence hub for your kitchen operations. Our primary goal is to bridge the gap between 
          creative culinary arts and rigorous financial precision.
        </p>

        <p style={descriptionStyle}>
          Through this dashboard, you can achieve <b>total cost control</b> by monitoring real-time ingredient 
          price fluctuations, ensuring that every plate served maintains your desired profit margin. 
          Beyond financial tracking, ResepKuPro acts as a digital vault for your intellectual property, 
          allowing you to standardize <b>Standard Operating Procedures (SOP)</b> and recipes across multiple 
          outlets.
        </p>

        <div style={actionGridStyle}>
          <button style={actionButtonStyle}>➕ New Menu</button>
          <button style={actionButtonStyle}>📝 Manage Recipes</button>
        </div>
      </div>

      <div style={watermarkStyle}>by Chef Arifin Holmes</div>
    </div>
  );
}

// --- STYLING (Diperbarui untuk mengakomodasi Sidebar) ---
const containerStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: '100vh',
  padding: '20px',
  backgroundImage: "linear-gradient(rgba(0,0,0,0.7), rgba(0,0,0,0.7)), url('https://images.unsplash.com/photo-1556910103-1c02745aae4d?q=80&w=1600')",
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundAttachment: 'fixed',
  marginLeft: '260px', // Ditambahkan agar tidak tertutup Sidebar
};

const welcomeCardStyle = {
  backgroundColor: 'white',
  color: '#2c3e50',
  padding: '40px',
  borderRadius: '24px',
  maxWidth: '700px',
  textAlign: 'center',
  boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
  borderBottom: '8px solid #d4af37',
};

const greetingStyle = {
  fontSize: '2.5rem',
  color: '#1a1a1a',
  marginBottom: '20px',
};

const descriptionStyle = {
  fontSize: '1.1rem',
  lineHeight: '1.6',
  color: '#555',
  marginBottom: '15px',
};

const actionGridStyle = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: '15px',
  marginTop: '30px',
};

const actionButtonStyle = {
  padding: '15px',
  backgroundColor: '#1a1a1a',
  color: 'white',
  border: 'none',
  borderRadius: '12px',
  cursor: 'pointer',
  fontWeight: 'bold',
};

const watermarkStyle = {
  marginTop: '40px',
  fontStyle: 'italic',
  color: '#d4af37',
  fontFamily: 'cursive',
};

export default Dashboard;