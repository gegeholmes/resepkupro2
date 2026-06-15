import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { supabase } from '../supabaseClient';

function Sidebar() {
  const location = useLocation(); // Untuk mengetahui halaman mana yang aktif

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Error logging out:', error.message);
    } else {
      // Secara otomatis App.jsx akan mendeteksi perubahan auth dan pindah ke Login
      window.location.href = '/login';
    }
  };

  const menuItems = [
    { name: 'Dashboard', icon: '📊', path: '/' },
    { name: 'Manage Ingredients', icon: '🥦', path: '/ingredients' },
    { name: 'Add New Menu', icon: '✨', path: '/add-menu' },
    { name: 'Manage Recipe Detail', icon: '📝', path: '/manage-recipe' },
    { name: 'Costing & SOP Analysis', icon: '⚖️', path: '/costing' },
    { name: 'Staff Recipe', icon: '👨‍🍳', path: '/staff-recipe' },
    { name: 'Manage Team', icon: '👥', path: '/team' },
    { name: 'Activity Log', icon: '📜', path: '/logs' },
  ];

  return (
    <div style={sidebarStyle}>
      <div style={headerStyle}>
        <h2 style={{ fontSize: '1.5rem', margin: 0 }}>ResepKuPro</h2>
      </div>

      <nav style={{ flex: 1 }}>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {menuItems.map((item, index) => {
            const isActive = location.pathname === item.path;
            return (
              <Link to={item.path} key={index} style={{ textDecoration: 'none', color: 'inherit' }}>
                <li style={{
                  ...listItemStyle,
                  backgroundColor: isActive ? '#d4af37' : 'transparent',
                  color: isActive ? 'black' : 'white',
                  fontWeight: isActive ? 'bold' : 'normal'
                }}>
                  <span style={{ marginRight: '12px', fontSize: '1.2rem' }}>{item.icon}</span>
                  <span>{item.name}</span>
                </li>
              </Link>
            );
          })}
        </ul>
      </nav>

      <div style={footerStyle}>
        <div onClick={handleLogout} style={logoutButtonStyle}>🚪 Log Out</div>
      </div>
    </div>
  );
}

const sidebarStyle = { width: '260px', height: '100vh', backgroundColor: '#1a1a1a', color: '#ecf0f1', display: 'flex', flexDirection: 'column', position: 'fixed', left: 0, top: 0 };
const headerStyle = { padding: '30px 20px', borderBottom: '1px solid #333', color: '#d4af37' };
const listItemStyle = { padding: '14px 20px', cursor: 'pointer', display: 'flex', alignItems: 'center', borderBottom: '1px solid #222' };
const footerStyle = { padding: '20px', borderTop: '1px solid #333' };
const logoutButtonStyle = { padding: '12px 15px', backgroundColor: '#e74c3c', color: 'white', borderRadius: '8px', cursor: 'pointer', textAlign: 'center', fontWeight: 'bold' };

export default Sidebar;