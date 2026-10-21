import { useState } from 'react';
import './App.css';
import Login from './pages/Login';
import Register from './pages/Register';
import ChangePwd from './pages/ChangePwd'; 
import Home from './pages/Home'; 

function App() {
  const [currentPage, setCurrentPage] = useState(() => {
    return localStorage.getItem('myToken') ? 'home' : 'login';
  });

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
          {currentPage === 'home' && <Home switchPage={setCurrentPage} />}
          {currentPage === 'changePwd' && <ChangePwd switchPage={setCurrentPage} />}
          
          <p className="down">© 2026 番茄专注</p>
        </div>
      </div>
    </div>
  );
}

export default App;