import { useState } from 'react';
import { Form, Input, Button, message } from 'antd';

function Register({ switchPage }) {
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    setLoading(true);
    try {
      //替换地址:
      //const url = 'http://127.0.0.1:4523/m1/8949616-8753380-default/api/register';
      
     const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: values.username,
        password: values.password,
      }),
    });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || '注册失败');
      }

      message.success('注册成功！请去登录');
      switchPage('login');
    } catch (error) {
    message.error(error.message || '注册失败');
    } finally {

      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="title">新用户注册</h1>
      <p className="subtitle">加入我们，开始专注</p>
      
      <Form onFinish={onFinish} style={{ width: '100%' }} size="large">
        <Form.Item name="username" rules={[{ required: true, message: '请设置用户名' },
        { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '必须以字母开头，且只能包含字母、数字和下划线' } ]}>
          <Input placeholder="设置用户名" className="antd-input" />
        </Form.Item>
        
        <Form.Item name="password" rules={[{ required: true, message: '请设置密码' }]}>
          <Input.Password placeholder="设置密码" className="antd-input" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} className="antd-btn">
            注 册
          </Button>
        </Form.Item>
      </Form>
      
      <p className="footer-text">
        已有账号？ 
        <a href="#" className="register-link" onClick={(e) => { e.preventDefault(); switchPage('login'); }}>
          返回登录
        </a>
      </p>
    </>
  );
}

export default Register;