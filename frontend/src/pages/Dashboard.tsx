import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { questionnaireApi, matchApi, userApi } from '../services/api';
import { formatNextMatchDate } from '../utils/date';

export default function Dashboard() {
  const { user, login } = useAuth();
  const [questionnaireStatus, setQuestionnaireStatus] = useState<string>('NOT_STARTED');
  const [matchStatus, setMatchStatus] = useState<{
    hasActiveCycle: boolean;
    optedIn: boolean | null;
    showResults: boolean;
  }>({ hasActiveCycle: false, optedIn: null, showResults: false });
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    major: user?.major || '',
    grade: user?.grade || 1,
    gender: user?.gender || 'MALE',
    wechat: user?.wechat || '',
    qq: user?.qq || '',
    phone: user?.phone || '',
  });
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [qStatus, mStatus] = await Promise.all([
        questionnaireApi.getStatus(),
        matchApi.getCurrent(),
      ]);
      console.log('[DEBUG] loadData result:', mStatus);
      setQuestionnaireStatus(qStatus.status);
      setMatchStatus({
        hasActiveCycle: mStatus.hasActiveCycle,
        optedIn: mStatus.optedIn,
        showResults: mStatus.showResults || false,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOptIn = async () => {
    try {
      await matchApi.optIn();
      alert('参与成功！');
      loadData();
    } catch (err) {
      console.error(err);
      alert('参与失败: ' + (err as Error).message);
    }
  };

  const handleOptOut = async () => {
    try {
      await matchApi.optOut();
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditSave = async () => {
    setSaving(true);
    try {
      const updatedUser = await userApi.updateProfile({
        name: editForm.name,
        bio: editForm.bio,
        major: editForm.major,
        grade: editForm.grade,
        gender: editForm.gender as 'MALE' | 'FEMALE' | 'OTHER',
        wechat: editForm.wechat || undefined,
        qq: editForm.qq || undefined,
        phone: editForm.phone || undefined,
      });
      login(localStorage.getItem('token')!, updatedUser);
      setIsEditing(false);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleEditCancel = () => {
    setEditForm({
      name: user?.name || '',
      bio: user?.bio || '',
      major: user?.major || '',
      grade: user?.grade || 1,
      gender: user?.gender || 'MALE',
      wechat: user?.wechat || '',
      qq: user?.qq || '',
      phone: user?.phone || '',
    });
    setIsEditing(false);
  };

  if (loading) return <div className="loading">加载中...</div>;

  const needsQuestionnaire = questionnaireStatus !== 'COMPLETED';

  const gradeLabels: Record<number, string> = {
    1: '大一',
    2: '大二',
    3: '大三',
    4: '大四',
    5: '研一',
    6: '研二+',
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>欢迎, {user?.name}</h1>
          <p>{user?.email}</p>
        </div>
        <button onClick={() => navigate('/questionnaire')} className="btn-secondary">
          填写问卷
        </button>
      </header>

      {needsQuestionnaire && (
        <div className="card warning-card">
          <h2>完成问卷，开启匹配之旅</h2>
          <p>填写问卷让我们更好地了解你，提高匹配质量</p>
          <button
            className="btn-primary"
            onClick={() => navigate('/questionnaire')}
          >
            立即填写
          </button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2>匹配</h2>
        </div>
        
        {!matchStatus.hasActiveCycle && matchStatus.optedIn === null ? (
          <div className="opt-section">
            <p>下次匹配将在 {formatNextMatchDate()} 发放</p>
            <p>现在参与即可获得匹配</p>
            <button className="btn-primary" onClick={handleOptIn}>
              参与匹配
            </button>
          </div>
        ) : matchStatus.optedIn === null ? (
          <div className="opt-section">
            <p>选择是否参与本周匹配</p>
            <div className="opt-buttons">
              <button className="btn-primary" onClick={handleOptIn}>
                参与匹配
              </button>
              <button className="btn-secondary" onClick={handleOptOut}>
                暂不参与
              </button>
            </div>
          </div>
        ) : matchStatus.optedIn ? (
          <div className="opt-section">
            {matchStatus.showResults ? (
              <>
                <p className="success-text">匹配结果已公布</p>
                <button className="btn-primary" onClick={() => navigate('/match')}>
                  查看匹配结果
                </button>
              </>
            ) : (
              <>
                <p className="success-text">你已参与本周匹配</p>
                <p className="text-muted">匹配结果将在 {formatNextMatchDate()} 公布</p>
                <button className="btn-secondary" onClick={() => navigate('/match')} style={{ marginTop: '12px' }}>
                  查看历史匹配
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="opt-section">
            <p>你已选择不参与本周匹配</p>
            <button className="btn-primary" onClick={handleOptIn}>
              重新参与
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2>个人资料</h2>
          {!isEditing && (
            <button className="edit-btn" onClick={() => setIsEditing(true)}>
              编辑
            </button>
          )}
        </div>
        
        {isEditing ? (
          <div className="edit-form">
            <div className="form-group">
              <label>姓名</label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>专业</label>
              <input
                type="text"
                value={editForm.major}
                onChange={(e) => setEditForm({ ...editForm, major: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>年级</label>
              <select
                value={editForm.grade}
                onChange={(e) => setEditForm({ ...editForm, grade: parseInt(e.target.value) })}
              >
                <option value={1}>大一</option>
                <option value={2}>大二</option>
                <option value={3}>大三</option>
                <option value={4}>大四</option>
                <option value={5}>研一</option>
                <option value={6}>研二+</option>
              </select>
            </div>
            <div className="form-group">
              <label>性别</label>
              <select
                value={editForm.gender}
                onChange={(e) => setEditForm({ ...editForm, gender: e.target.value as 'MALE' | 'FEMALE' | 'OTHER' })}
              >
                <option value="MALE">男</option>
                <option value="FEMALE">女</option>
                <option value="OTHER">其他</option>
              </select>
            </div>
            <div className="form-group">
              <label>微信号</label>
              <input
                type="text"
                value={editForm.wechat}
                onChange={(e) => setEditForm({ ...editForm, wechat: e.target.value })}
                placeholder="用于匹配成功后联系"
              />
            </div>
            <div className="form-group">
              <label>QQ号</label>
              <input
                type="text"
                value={editForm.qq}
                onChange={(e) => setEditForm({ ...editForm, qq: e.target.value })}
                placeholder="用于匹配成功后联系"
              />
            </div>
            <div className="form-group">
              <label>手机号</label>
              <input
                type="text"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                placeholder="用于匹配成功后联系"
              />
            </div>
            <p className="form-hint">请至少填写一种联系方式，以便匹配成功后对方联系你</p>
            <div className="form-group">
              <label>个人简介</label>
              <textarea
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                placeholder="介绍一下自己..."
                rows={3}
              />
            </div>
            <div className="edit-actions">
              <button className="btn-secondary" onClick={handleEditCancel}>
                取消
              </button>
              <button className="btn-primary" onClick={handleEditSave} disabled={saving}>
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </div>
        ) : (
          <div className="profile-info">
            <p><strong>姓名：</strong>{user?.name}</p>
            <p><strong>年级：</strong>{gradeLabels[user?.grade || 1]}</p>
            <p><strong>专业：</strong>{user?.major}</p>
            <p><strong>性别：</strong>{user?.gender === 'MALE' ? '男' : user?.gender === 'FEMALE' ? '女' : '其他'}</p>
            {(user?.wechat || user?.qq || user?.phone) && (
              <div className="contact-info">
                <strong>联系方式：</strong>
                {user?.wechat && <p>微信: {user.wechat}</p>}
                {user?.qq && <p>QQ: {user.qq}</p>}
                {user?.phone && <p>电话: {user.phone}</p>}
              </div>
            )}
            {user?.bio && <p><strong>简介：</strong>{user.bio}</p>}
          </div>
        )}
      </div>

      <button onClick={() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }} className="logout-btn">
        退出登录
      </button>
    </div>
  );
}
