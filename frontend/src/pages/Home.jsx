function Home({ switchPage,onLogout }) {
  const handleLogout = () => {
    localStorage.removeItem('myToken');
    //switchPage('login');
  };

  return (
    <>
      <h1 className="title">登录成功</h1>
      <p className="subtitle">这里是临时测试主页</p>
      
      <div style={{ marginTop: '30px', display: 'flex', flexDirection: 'column', gap: '15px', width: '100%' }}>
        <button className="login-btn" onClick={() => alert('这里以后是番茄钟')}>
          开始专注
        </button>
        
        <button className="login-btn" style={{ backgroundColor: '#555' }} onClick={() => switchPage('changePwd')}>
          修改密码
        </button>

        <button className="login-btn" style={{ backgroundColor: '#ccc', color: '#333' }} onClick={onLogout}>
          退出登录
        </button>
      </div>
    </>
  );
}

export default Home;