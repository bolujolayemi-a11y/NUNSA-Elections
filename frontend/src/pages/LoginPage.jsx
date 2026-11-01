import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { IMaskInput } from 'react-imask';
import api from '../api/client';
import useAuthStore from '../store/authStore';
import SiteLockedScreen from '../components/SiteLockedScreen';

export default function LoginPage() {
  const [matric, setMatric] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [siteEnabled, setSiteEnabled] = useState(true);
  const [checkingStatus, setCheckingStatus] = useState(true);

  const { loginVoter } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/master/site-status')
      .then(({ data }) => setSiteEnabled(data.site_enabled))
      .catch(() => setSiteEnabled(true))
      .finally(() => setCheckingStatus(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!matric.trim()) {
      setError('Please enter your matric number');
      return;
    }

    setLoading(true);

    try {
      const loginResponse = await api.post('/auth/voter/login', {
        matric_number: matric.toUpperCase().trim(),
      });

      loginVoter(loginResponse.data.token, {
        ...loginResponse.data.voter,
        role: 'voter',
      });

      loginResponse.data.voter.has_voted ? navigate('/success') : navigate('/vote');
      
    } catch (err) {
      if (err.response?.data?.site_disabled) {
        setSiteEnabled(false);
      } else if (err.response?.data?.not_registered) {
        setError('Matric number not found or not accredited. Kindly contact the electoral committee.');
      } else if (err.response?.status === 403) {
        setError(err.response.data.error || 'You have not been verified yet. Please contact the electoral committee.');
      } else {
        setError(err.response?.data?.error || 'Login failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (checkingStatus) return null;
  if (!siteEnabled) return <SiteLockedScreen />;

  return (
    <div className="voter-login">
      <header className="voter-login-header">
        <span><span>NUNSA</span>UNIMED</span>
      </header>
      <main className="voter-login-seal">
        <div className="voter-login-content">
          <div className="voter-login-panel">
            <div className="voter-login-heading">
              <div className="voter-login-icon">🗳️</div>
              <h1>NUNSA UNIMED Chapter Election</h1>
              <p>Enter your matric number to access the voting portal</p>
            </div>

            <div className="card voter-login-card">
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-group">
                  <label htmlFor="matric">Matric Number</label>
                  <IMaskInput
                    id="matric"
                    mask="aaa/00/0000"
                    definitions={{ a: /[A-Za-z]/, 0: /\d/ }}
                    value={matric}
                    onAccept={(value) => setMatric(value.toUpperCase())}
                    placeholder="NUS/21/0321"
                    autoComplete="off"
                    style={{ width: '100%', fontSize: '16px', padding: '14px 16px', letterSpacing: '0.5px' }}
                  />
                </div>

                {error && <div className="error-msg" style={{ fontSize: '0.85rem', lineHeight: 1.4 }}>{error}</div>}

                <button className="btn-primary" type="submit" disabled={loading} style={{ width: '100%', padding: '14px', fontSize: '1rem', marginTop: 4 }}>
                  {loading ? 'Verifying...' : 'Access Ballot →'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}