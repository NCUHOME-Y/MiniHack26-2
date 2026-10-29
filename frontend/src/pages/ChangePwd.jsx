import { useState } from 'react';
import { Form, Input, Button, message } from 'antd';
import { request } from '../api/client';
import { getSession, clearSession } from '../config/session';

function ChangePwd({ switchPage }) {
  const [loading, setLoading] = useState(false);

  const onFinish = async (values) => {
    //如果新密码和旧密码一样，直接拦截
    if (values.old_password === values.new_password) {
      return message.error("新密码不能和旧密码相同！");
    }
    // 真正的身份校验在后端中间件；这里只是提前给个友好提示
    if (!getSession()) {
      message.error("登录过期，请重新登录");
      return switchPage('login');
    }

    setLoading(true);
    try {
      // 替换地址:接口路径是 /api/password，方法必须是 PUT
      //const url = 'http://127.0.0.1:4523/m1/8949616-8753380-default/api/password';
      
      // 请求体里只有新旧密码：是谁由 Authorization 头里的 token 决定，
      // 客户端在请求体里写 username / token 都不算数
      const data = await request('/password', {
        method: 'PUT',
        body: {
          old_password: values.old_password,
          new_password: values.new_password,
        },
      });

      // 401（token 失效）由 client 统一拦下并跳登录页，这里不用单独处理
      message.success(data.message || "密码修改成功！请重新登录。");
      // 修改成功后清除旧 token，强制退回登录页
      clearSession();//顺便把username也清了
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
        {/* 用户名输入框已删除：改密码不认识请求体里的用户名，是谁由 token 决定 */}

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
