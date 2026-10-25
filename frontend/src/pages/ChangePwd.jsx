import { useState } from 'react';
import { Form, Input, Button, message } from 'antd';
import { getAuthToken, clearAuthToken } from '../config/authToken';

function ChangePwd({ switchPage }) {
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    //如果新密码和旧密码一样，直接拦截
    if (values.old_password === values.new_password) {
      return message.error("新密码不能和旧密码相同！");
    }
    const token = getAuthToken();
    if (!token) {
      message.error("登录过期，请重新登录");
      return switchPage('login');
    }

    setLoading(true);
    try {
      // 替换地址:接口路径是 /api/password，方法必须是 PUT
      //const url = 'http://127.0.0.1:4523/m1/8949616-8753380-default/api/password';
      
      const res = await fetch('/api/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: values.username,
        old_password: values.old_password,
        new_password: values.new_password,
        token,// 放body
      }),
    });
    const data = await res.json();

      if (!res.ok) {
      throw new Error(data.message || '修改失败');
    }

      message.success("密码修改成功！请重新登录。");
      // 修改成功后清除旧 token，强制退回登录页
      clearAuthToken();
      localStorage.removeItem('username');//顺便把username也清了吧
      switchPage('login');
      
    } catch (error) {
      message.error(error.message || "修改失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="title">修改密码</h1>
      <p className="subtitle">请填写信息以修改密码</p>
      
      <Form onFinish={onFinish} style={{ width: '100%' }} size="large">
        <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' },
          { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '必须以字母开头，且只能包含字母、数字和下划线' }
        ]}>
          <Input placeholder="请输入用户名" className="antd-input" />
        </Form.Item>

        <Form.Item name="old_password" rules={[{ required: true, message: '请输入旧密码' }]}>
          <Input.Password placeholder="请输入旧密码" className="antd-input" />
        </Form.Item>
        
        <Form.Item name="new_password" rules={[{ required: true, message: '请输入新密码' }]}>
          <Input.Password placeholder="请输入新密码" className="antd-input" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={loading} className="antd-btn">
            确认修改
          </Button>
        </Form.Item>
      </Form>
      
      <p className="footer-text">
        <a href="#" className="register-link" onClick={(e) => { e.preventDefault(); switchPage('home'); }}>
          取消并返回
        </a>
      </p>
    </>
  );
}

export default ChangePwd;