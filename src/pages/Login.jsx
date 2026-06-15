import React, { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert("Gagal Login: " + error.message);
    } else {
      // Refresh halaman untuk memicu pengecekan auth di App.jsx
      window.location.reload();
    }
    setLoading(false);
  };

  return (
    <div style={splitContainer}>
      {/* Sisi Kiri: Visual Branding (Hanya muncul di Desktop) */}
      <div style={visualSide}>
        <div style={logoWhite}>ResepKuPro</div>
        <h1 style={visualTitle}>Elevate Your Kitchen Intelligence.</h1>
        <p style={visualText}>The all-in-one professional system designed for chefs to manage recipes and streamline kitchen operations.</p>
        <div style={featureList}>
          <div style={featureItem}>● Precision Recipe Costing</div>
          <div style={featureItem}>● Team Collaboration</div>
          <div style={featureItem}>● Multi-Outlet Support</div>
        </div>
      </div>

      {/* Sisi Kanan: Form Auth */}
      <div style={formSide}>
        <div style={authCard}>
          <div style={mobileLogo}>ResepKuPro</div>
          <h2 style={{ fontSize: '28px', color: '#1a1a1a', marginBottom: '8px' }}>Welcome Back</h2>
          <p style={{ color: '#64748b', marginBottom: '32px' }}>Enter your details to access your dashboard.</p>
          
          <form onSubmit={handleLogin}>
            <label style={labelStyle}>Email Address</label>
            <input 
              type="email" 
              placeholder="chef@restaurant.com" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              style={inputStyle} 
              required 
            />
            
            <label style={labelStyle}>Password</label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="••••••••" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                style={inputStyle} 
                required 
              />
              <span 
                onClick={() => setShowPassword(!showPassword)}
                style={toggleEye}
              >
                {showPassword ? '👁️‍🗨️' : '👁️'}
              </span>
            </div>

            <button type="submit" style={btnPrimary} disabled={loading}>
              {loading ? 'Processing...' : 'Login to System'}
            </button>
          </form>
          
          <div style={divider}><span>ATAU</span></div>
          <p style={{ textAlign: 'center', fontSize: '14px', color: '#64748b' }}>
            Belum punya akun? <span style={{ color: '#d4af37', fontWeight: 'bold' }}>Hubungi Admin</span>
          </p>
        </div>
      </div>
    </div>
  );
}

// --- STYLING (Menyesuaikan auth.html) ---
const splitContainer = { display: 'flex', width: '100%', minHeight: '100vh', fontFamily: "'Inter', sans-serif" };
const visualSide = { flex: '1.2', background: 'linear-gradient(rgba(0,0,0,0.7), rgba(0,0,0,0.7)), url("https://images.unsplash.com/photo-1556910103-1c02745aae4d?fit=crop&w=1350&q=80")', backgroundSize: 'cover', backgroundPosition: 'center', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '80px', color: 'white' };
const logoWhite = { fontSize: '42px', color: '#d4af37', fontWeight: 'bold', marginBottom: '40px', fontFamily: "'Playfair Display', serif" };
const visualTitle = { fontSize: '56px', lineHeight: '1.1', marginBottom: '24px', fontFamily: "'Playfair Display', serif" };
const visualText = { fontSize: '18px', color: '#e2e8f0', maxWidth: '500px', marginBottom: '40px' };
const featureList = { display: 'flex', flexDirection: 'column', gap: '15px' };
const featureItem = { fontWeight: '500', color: '#d4af37' };

const formSide = { flex: '0.8', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '40px', background: '#fff' };
const authCard = { width: '100%', maxWidth: '400px' };
const mobileLogo = { display: 'none', color: '#d4af37', fontSize: '32px', fontWeight: 'bold', textAlign: 'center', marginBottom: '20px' };
const labelStyle = { display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '8px', color: '#334155' };
const inputStyle = { width: '100%', padding: '12px 16px', marginBottom: '20px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '14px', outline: 'none' };
const toggleEye = { position: 'absolute', right: '15px', top: '12px', cursor: 'pointer', color: '#94a3b8' };
const btnPrimary = { width: '100%', padding: '14px', background: '#1a1a1a', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer', border: '1px solid #d4af37' };
const divider = { margin: '24px 0', display: 'flex', alignItems: 'center', textAlign: 'center', color: '#cbd5e1', fontSize: '12px' };

export default Login;