import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { matchApi, MatchResult } from '../services/api';
import { formatDate } from '../utils/date';

interface MatchStats {
  totalParticipants: number;
  totalMatches: number;
  unmatchedCount: number;
}

interface UserStatus {
  hasMatch: boolean;
  isUnmatched: boolean;
  unmatchedReasons: string[];
}

export default function Match() {
  const [currentMatch, setCurrentMatch] = useState<MatchResult | null>(null);
  const [stats, setStats] = useState<MatchStats | null>(null);
  const [userStatus, setUserStatus] = useState<UserStatus | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [history, setHistory] = useState<Array<{
    id: string;
    compatibilityScore: number;
    matchReasons: string[];
    partner: MatchResult['partner'];
    createdAt: string;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [releasing, setReleasing] = useState(false);

  useEffect(() => {
    loadMatches();
  }, []);

  const loadMatches = async () => {
    try {
      const [current, hist] = await Promise.all([
        matchApi.getCurrent(),
        matchApi.getHistory(),
      ]);
      setCurrentMatch(current.match || null);
      setStats(current.stats || null);
      setUserStatus(current.userStatus || null);
      setShowResults(current.showResults || false);
      setHistory(hist);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRelease = async () => {
    if (!confirm('确定释放匹配状态吗？释放后您可以参与下一周的匹配。')) return;
    
    setReleasing(true);
    try {
      const result = await matchApi.release();
      alert(result.message);
      loadMatches();
    } catch (err) {
      console.error(err);
      alert('释放失败，请稍后重试');
    } finally {
      setReleasing(false);
    }
  };

  if (loading) return <div className="loading">加载中...</div>;

  return (
    <div className="match-page">
      <header className="page-header">
        <Link to="/dashboard" className="back-link">← 返回</Link>
        <h1>匹配结果</h1>
      </header>

      {stats && showResults && (
        <div className="card stats-card">
          <h3>本周匹配统计</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-value">{stats.totalParticipants}</span>
              <span className="stat-label">参与人数</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.totalMatches}</span>
              <span className="stat-label">成功匹配</span>
            </div>
            <div className="stat-item">
              <span className="stat-value">{stats.unmatchedCount}</span>
              <span className="stat-label">轮空人数</span>
            </div>
          </div>
        </div>
      )}

      {userStatus?.hasMatch && currentMatch && showResults ? (
        <div className="card match-card">
          <div className="avatar-placeholder">
            {currentMatch.partner.name[0]}
          </div>
          <div className="partner-info">
            <h3>{currentMatch.partner.name}</h3>
            <p>{currentMatch.partner.grade}年级 · {currentMatch.partner.major}</p>
          </div>
          
          <div className="match-score">
            <span className="score">{Math.round(currentMatch.compatibilityScore * 100)}%</span>
            <span className="label">匹配度</span>
          </div>

          <div className="match-reasons">
            <h4>匹配原因</h4>
            <ul>
              {currentMatch.matchReasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          </div>

          <button className="btn-primary" onClick={() => setShowContactModal(true)}>联系ta</button>

          <div style={{ marginTop: '16px' }}>
            <button 
              className="btn-secondary" 
              onClick={handleRelease}
              disabled={releasing}
              style={{ width: '100%' }}
            >
              {releasing ? '释放中...' : '释放匹配状态，参与下一周匹配'}
            </button>
          </div>
        </div>
      ) : userStatus?.isUnmatched ? (
        <div className="card unmatched-card">
          <div className="unmatched-icon">😢</div>
          <h3 className="unmatched-title">本周轮空</h3>
          
          {userStatus.unmatchedReasons.length > 0 && (
            <div className="unmatched-reasons">
              <h4>可能原因</h4>
              {userStatus.unmatchedReasons.map((reason, idx) => (
                <p key={idx} className="reason-item">{reason}</p>
              ))}
            </div>
          )}

          <div className="unmatched-suggestions">
            <h4>建议</h4>
            <ul>
              <li>完善个人资料和联系方式，增加被联系的可能性</li>
              <li>下一周继续参与匹配</li>
              <li>邀请更多同学参与，增加匹配机会</li>
            </ul>
          </div>

          <button 
            className="btn-secondary" 
            onClick={handleRelease}
            disabled={releasing}
            style={{ width: '100%' }}
          >
            {releasing ? '释放中...' : '释放匹配状态，参与下一周匹配'}
          </button>
        </div>
      ) : !userStatus?.hasMatch && userStatus?.isUnmatched === false ? (
        <div className="card">
          <p className="text-center">本周还没有匹配</p>
          <p className="text-muted text-center">参与匹配后，结果将在周二晚9点公布</p>
        </div>
      ) : (
        <div className="card">
          <p className="text-center">暂无匹配信息</p>
        </div>
      )}

      {history.length > 0 && (
        <div className="history-section">
          <h2>历史匹配</h2>
          {history.map((match, idx) => (
            <div key={match.id} className="card history-card">
              <div className="history-meta">
                匹配 #{history.length - idx} · {formatDate(match.createdAt)}
              </div>
              <div className="history-header">
                <div className="avatar-placeholder small">
                  {match.partner.name[0]}
                </div>
                <div>
                  <h3>{match.partner.name}</h3>
                  <p>{match.partner.grade}年级 · {match.partner.major}</p>
                </div>
                <div className="history-score">
                  {Math.round(match.compatibilityScore * 100)}%
                </div>
              </div>
              <ul className="history-reasons">
                {match.matchReasons.slice(0, 3).map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
              {(match.partner.wechat || match.partner.qq || match.partner.phone) && (
                <div className="history-contact">
                  <p className="contact-label">联系方式：</p>
                  {match.partner.wechat && <p>微信: {match.partner.wechat}</p>}
                  {match.partner.qq && <p>QQ: {match.partner.qq}</p>}
                  {match.partner.phone && <p>电话: {match.partner.phone}</p>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showContactModal && currentMatch && (
        <div className="modal-overlay" onClick={() => setShowContactModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>联系方式</h2>
            <p className="modal-subtitle">对方已完善联系方式，你可以联系ta啦！</p>
            
            <div className="contact-card">
              <div className="contact-avatar">
                {currentMatch.partner.name[0]}
              </div>
              <h3>{currentMatch.partner.name}</h3>
              <p>{currentMatch.partner.grade}年级 · {currentMatch.partner.major}</p>
            </div>

            <div className="contact-methods">
              {currentMatch.partner.wechat && (
                <div className="contact-item">
                  <span className="contact-label">微信</span>
                  <span className="contact-value">{currentMatch.partner.wechat}</span>
                </div>
              )}
              {currentMatch.partner.qq && (
                <div className="contact-item">
                  <span className="contact-label">QQ</span>
                  <span className="contact-value">{currentMatch.partner.qq}</span>
                </div>
              )}
              {currentMatch.partner.phone && (
                <div className="contact-item">
                  <span className="contact-label">电话</span>
                  <span className="contact-value">{currentMatch.partner.phone}</span>
                </div>
              )}
            </div>

            {!currentMatch.partner.wechat && !currentMatch.partner.qq && !currentMatch.partner.phone && (
              <div className="no-contact">
                <p>对方暂未填写联系方式</p>
                <p className="text-muted">提醒：完善个人资料中的联系方式可以让匹配对象更容易联系到你</p>
              </div>
            )}

            <button className="btn-secondary" onClick={() => setShowContactModal(false)}>
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
