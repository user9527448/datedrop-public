import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authApi } from '../services/api';
import { useAuth } from '../App';

export default function Register() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    gender: 'MALE' as 'MALE' | 'FEMALE' | 'OTHER',
    grade: 1,
    major: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('两次密码输入不一致');
      return;
    }

    if (formData.password.length < 8) {
      setError('密码至少需要8位');
      return;
    }

    setLoading(true);

    try {
      const { user, token } = await authApi.register({
        email: formData.email,
        password: formData.password,
        name: formData.name,
        gender: formData.gender,
        grade: Number(formData.grade),
        major: formData.major,
      });
      login(token, user);
      navigate('/questionnaire');
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>DateDrop</h1>
        <p className="subtitle">加入寻找真爱的旅程</p>

        <form onSubmit={handleSubmit}>
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label htmlFor="email">学校邮箱</label>
            <input
              id="email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="your.name@university.edu"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="name">姓名</label>
            <input
              id="name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="真实姓名"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="gender">性别</label>
              <select
                id="gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="MALE">男</option>
                <option value="FEMALE">女</option>
                <option value="OTHER">其他</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="grade">年级</label>
              <select
                id="grade"
                name="grade"
                value={formData.grade}
                onChange={handleChange}
              >
                <option value={1}>大一</option>
                <option value={2}>大二</option>
                <option value={3}>大三</option>
                <option value={4}>大四</option>
                <option value={5}>研一</option>
                <option value={6}>研二+</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="major">专业</label>
            <input
              id="major"
              name="major"
              type="text"
              value={formData.major}
              onChange={handleChange}
              placeholder="计算机科学"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">密码</label>
            <input
              id="password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="至少8位"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">确认密码</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="再次输入密码"
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? '注册中...' : '注册'}
          </button>
        </form>

        <p className="auth-link">
          已有账号？<Link to="/login">立即登录</Link>
        </p>
      </div>
    </div>
  );
}
