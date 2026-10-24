import { useState } from 'react';
import { Form, Input, Button, message } from 'antd';
import { setAuthToken } from '../config/authToken';

function Login({ switchPage }) {
  const [loading, setLoading] = useState(false);//

  const onFinish = async (values) => {
    setLoading(true);
    try {
      // 替换地址
      // const url = 'http://localhost:8080/api/login';
      
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: values.username,
          password: values.password,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || '登录失败');
      }

      // 与后端登录响应字段保持一致：data.token 写入统一的 token key，
      // 日记接口、修改密码和退出登录都会从这个 key 读取。
      setAuthToken(data.token);
      localStorage.setItem('username', data.username || values.username);
      
      // 强行拦截测试
      //if (values.password !== '123456') {
      //  throw new Error('密码必须是 123456');
      // }

      
      message.success("登录成功！");
      switchPage('home');
      
    } catch (error) {
      message.error(error.message || "登录失败，请检查网络");
    } finally {
      setLoading(false);//
    }
  };

  return (
    <>
      <h1 className="title">番茄专注</h1>
      <p className="subtitle">专注，从一颗番茄开始</p>
      
      <Form onFinish={onFinish} style={{ width: '100%' }} size="large">
        <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' },
          { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '必须以字母开头，且只能包含字母、数字和下划线' }]}>
          <Input placeholder="请输入用户名" className="antd-input" />
        </Form.Item>
        
        <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
          <Input.Password placeholder="请输入密码" className="antd-input" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} className="antd-btn">
            登 录
          </Button>
        </Form.Item>
      </Form>
      
      <p className="footer-text">
        还没有账号？ 
        <a href="#" className="register-link" onClick={(e) => { e.preventDefault(); switchPage('register'); }}>
          立即注册
        </a>
      </p>
    </>
  );
}

export default Login;