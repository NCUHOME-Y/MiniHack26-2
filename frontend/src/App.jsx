import { useEffect, useState } from 'react';
import './App.css';
import Login from './pages/Login';
import Register from './pages/Register';
import ChangePwd from './pages/ChangePwd'; 
import Home from './pages/Home.jsx'; //
import { request, setUnauthorizedHandler } from './api/client';
import { getSession, clearSession } from './config/session';

function App() {
  const [currentPage, setCurrentPage] = useState(() => {
    // token 和用户名必须同时存在才算登录，缺一个都回登录页
    return getSession() ? 'home' : 'login';
  });

  // 任何接口拿到 401（token 过期 / 后端重启 / 被顶号）都统一退回登录页，
  // 不用在每个页面各判一次
  useEffect(() => {
    setUnauthorizedHandler(() => setCurrentPage('login'));
  }, []);

  //退出登录的逻辑（通过onLogout传给主页面
  const handleLogout=async()=>{

    // token 由 client 统一注入 Authorization 头，请求体里不再出现 token
    await request('/logout', { method: 'POST' }).catch(()=>{});
    clearSession();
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