import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { questionnaireApi, type Questionnaire } from '../services/api';

interface Question {
  id: string;
  text: string;
  type?: string;
  options?: string[];
  category: string;
}

export default function QuestionnairePage() {
  const [questionnaire, setQuestionnaire] = useState<Questionnaire | null>(null);
  const [answers, setAnswers] = useState<Record<string, number | string | boolean>>({});
  const [currentCategory, setCurrentCategory] = useState('values');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadQuestionnaire();
  }, []);

  const loadQuestionnaire = async () => {
    try {
      const data = await questionnaireApi.get();
      setQuestionnaire(data);
      setAnswers(data.answers || {});
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (questionId: string, value: number | string | boolean) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSave = async (status: string) => {
    setSaving(true);
    try {
      await questionnaireApi.submit(answers, status);
      if (status === 'COMPLETED') {
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">加载中...</div>;

  const categories = ['values', 'lifestyle', 'politics', 'romance', 'required', 'personal'];
  const categoryNames: Record<string, string> = {
    values: '核心价值观',
    lifestyle: '生活方式',
    politics: '政治立场',
    romance: '恋爱观',
    required: '必选项',
    personal: '个人情况',
  };

  const questions = questionnaire?.questions[currentCategory] || [];

  const progress = Math.round(
    ((Object.keys(answers).length) / 72) * 100
  );

  return (
    <div className="questionnaire-container">
      <header className="questionnaire-header">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>
          ← 返回主页
        </button>
        <h1>了解真实的你</h1>
        <p>完成问卷，获得最佳匹配</p>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <p className="progress-text">{progress}% 已完成</p>
      </header>

      <nav className="category-tabs">
        {categories.map((cat) => (
          <button
            key={cat}
            className={`tab ${currentCategory === cat ? 'active' : ''}`}
            onClick={() => setCurrentCategory(cat)}
          >
            {categoryNames[cat]}
          </button>
        ))}
      </nav>

      <div className="questions-section">
        <h2>{categoryNames[currentCategory]}</h2>

        {questions.map((q: Question) => (
          <div key={q.id} className="question-card">
            <p className="question-text">{q.text}</p>

            {q.type === 'boolean' ? (
              <div className="boolean-options">
                <label>
                  <input
                    type="radio"
                    name={q.id}
                    checked={answers[q.id] === true}
                    onChange={() => handleAnswer(q.id, true)}
                  />
                  是
                </label>
                <label>
                  <input
                    type="radio"
                    name={q.id}
                    checked={answers[q.id] === false}
                    onChange={() => handleAnswer(q.id, false)}
                  />
                  否
                </label>
              </div>
            ) : q.options ? (
              <div className="scale-options">
                {q.options.map((opt, idx) => (
                  <label key={idx} className={`scale-option ${answers[q.id] === idx ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name={q.id}
                      value={idx}
                      checked={answers[q.id] === idx}
                      onChange={() => handleAnswer(q.id, idx)}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            ) : (
              <div className="scale-options">
                {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                  <label key={num} className={`scale-num ${answers[q.id] === num ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name={q.id}
                      value={num}
                      checked={answers[q.id] === num}
                      onChange={() => handleAnswer(q.id, num)}
                    />
                    {num}
                  </label>
                ))}
                <div className="scale-labels">
                  <span>完全不同意</span>
                  <span>完全同意</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="questionnaire-actions">
        <button
          className="btn-secondary"
          onClick={() => handleSave('IN_PROGRESS')}
          disabled={saving}
        >
          {saving ? '保存中...' : '保存进度'}
        </button>
        <button
          className="btn-primary"
          onClick={() => handleSave('COMPLETED')}
          disabled={saving || progress < 50}
        >
          提交问卷
        </button>
      </div>
    </div>
  );
}
