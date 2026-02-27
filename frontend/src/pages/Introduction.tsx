import { Link } from 'react-router-dom';

export default function Introduction() {
  return (
    <div className="introduction-page">
      <header className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">DateDrop</h1>
          <p className="hero-subtitle">高校学生 AI 相亲匹配平台</p>
          <p className="hero-description">
            基于心理学问卷，每周为你匹配最合适的恋爱对象
          </p>
          <div className="hero-buttons">
            <Link to="/login" className="btn-primary btn-large">
              立即登录
            </Link>
            <Link to="/register" className="btn-secondary btn-large">
              立即注册
            </Link>
          </div>
        </div>
      </header>

      {/* Glass Orbs - iOS Theme Decorative Elements */}
      <div className="glass-orb glass-orb-1" />
      <div className="glass-orb glass-orb-2" />
      <div className="glass-orb glass-orb-3" />
      <div className="glass-orb glass-orb-4" />
      <div className="glass-orb glass-orb-5" />
      <div className="glass-orb glass-orb-1" />
      <div className="glass-orb glass-orb-2" />
      <div className="glass-orb glass-orb-3" />

      <main className="introduction-main">
        <section className="features-section">
          <div className="container">
            <h2 className="section-title">平台特色</h2>
            <div className="features-grid">
              <article className="feature-card">
                <div className="feature-icon">🤔</div>
                <h3>智能匹配</h3>
                <p>基于66道心理学问卷，AI算法精准匹配</p>
              </article>
              <article className="feature-card">
                <div className="feature-icon">📊</div>
                <h3>数据驱动</h3>
                <p>多维度分析，提供科学的匹配依据</p>
              </article>
              <article className="feature-card">
                <div className="feature-icon">🔥</div>
                <h3>每周更新</h3>
                <p>每周二晚9点发放新匹配，保持新鲜感</p>
              </article>
              <article className="feature-card">
                <div className="feature-icon">👤</div>
                <h3>隐私安全</h3>
                <p>严格的数据保护，你的信息安全可靠</p>
              </article>
            </div>
          </div>
        </section>

        <section className="how-it-works">
          <div className="container">
            <h2 className="section-title">使用流程</h2>
            <div className="steps-container">
              <article className="step-item">
                <div className="step-number">1</div>
                <h3>注册登录</h3>
                <p>创建你的个人资料</p>
              </article>
              <article className="step-item">
                <div className="step-number">2</div>
                <h3>填写问卷</h3>
                <p>完成66道心理学题目</p>
              </article>
              <article className="step-item">
                <div className="step-number">3</div>
                <h3>等待匹配</h3>
                <p>每周二晚9点发放结果</p>
              </article>
              <article className="step-item">
                <div className="step-number">4</div>
                <h3>开始约会</h3>
                <p>与匹配对象联系并约会</p>
              </article>
            </div>
          </div>
        </section>
      </main>

      <footer className="introduction-footer">
        <div className="container">
          <p>&copy; 2024 DateDrop. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
