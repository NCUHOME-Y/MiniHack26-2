import { useState } from 'react';
import './App.css';
import Login from './pages/Login';
import Register from './pages/Register';
import ChangePwd from './pages/ChangePwd'; 
import Home from './pages/Home.jsx'; //
import { getAuthToken, clearAuthToken } from './config/authToken';

function App() {
  const [currentPage, setCurrentPage] = useState(() => {
    return getAuthToken() ? 'home' : 'login';
  });

  //退出登录的逻辑（通过onLogout传给主页面
  const handleLogout=async()=>{
    const token = getAuthToken();
    if(token){
      await fetch('/api/logout',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({token}),
      }).catch(()=>{});

    }
    clearAuthToken();
    localStorage.removeItem('username');
    setCurrentPage('login');
  }
  // 番茄钟页面(全屏,不套卡片框架
  if (currentPage === 'home') {
    return (
      <Home
        switchPage={setCurrentPage}
        onLogout={handleLogout}
      />
    );
  }
  
  return (
    <div className="page-bg">
      <div className="card">
        <div className="header">
          <div className="dots">
            <span className="dot red"></span>
            <span className="dot yellow"></span>
            <span className="dot green"></span>
          </div>
          <span className="header-title">番茄专注</span>
        </div>

        <div className="content">
          <div className="logo">🍅</div>
          
          {currentPage === 'login' && <Login switchPage={setCurrentPage} />}
          {currentPage === 'register' && <Register switchPage={setCurrentPage} />}
          
          {currentPage === 'changePwd' && <ChangePwd switchPage={setCurrentPage} />}
          
          <p className="down">© 2026 番茄专注</p>
        </div>
      </div>
    </div>
  );
}

export default App;