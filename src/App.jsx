import React, { useState, useEffect } from 'react';
import { Check, X, RefreshCw, Github, Settings, FileText, GitPullRequest } from 'lucide-react';

const API_BASE = 'http://localhost:8080/api';

export default function AICodeReviewAgent() {
  const [step, setStep] = useState('auth');
  const [authType, setAuthType] = useState('pat');
  const [pat, setPat] = useState('');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [user, setUser] = useState(null);
  const [repos, setRepos] = useState([]);
  const [selectedRepos, setSelectedRepos] = useState(new Set());
  const [configuredRepos, setConfiguredRepos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const connectGithub = async () => {
    setIsConnecting(true);
    setError(null);
    
    try {
      const payload = authType === 'pat' 
        ? { pat }
        : { clientId, clientSecret };
      
      const response = await fetch(`${API_BASE}/github/connect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) throw new Error('Connection failed');
      
      const data = await response.json();
      setUser(data.user);
      setConnectionStatus('connected');
      setStep('repos');
      await fetchRepositories();
    } catch (err) {
      setError(err.message);
      setConnectionStatus('failed');
    } finally {
      setIsConnecting(false);
    }
  };

  const fetchRepositories = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/github/repositories`);
      if (!response.ok) throw new Error('Failed to fetch repositories');
      const data = await response.json();
      setRepos(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleRepoSelection = (repoId) => {
    const newSelected = new Set(selectedRepos);
    if (newSelected.has(repoId)) {
      newSelected.delete(repoId);
    } else {
      newSelected.add(repoId);
    }
    setSelectedRepos(newSelected);
  };

  const configureRepositories = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE}/config/repositories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repositoryIds: Array.from(selectedRepos)
        })
      });
      
      if (!response.ok) throw new Error('Configuration failed');
      
      await fetchConfiguredRepos();
      setStep('configured');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchConfiguredRepos = async () => {
    try {
      const response = await fetch(`${API_BASE}/config/repositories`);
      if (!response.ok) throw new Error('Failed to fetch configured repos');
      const data = await response.json();
      setConfiguredRepos(data);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (step === 'configured') {
      const interval = setInterval(fetchConfiguredRepos, 5000);
      return () => clearInterval(interval);
    }
  }, [step]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <Github className="w-12 h-12 text-purple-400 mr-3" />
            <h1 className="text-4xl font-bold text-white">AI PR Review Agent</h1>
          </div>
          <p className="text-purple-300">Automated code review powered by AI</p>
        </div>

        {step === 'auth' && (
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-6">Connect GitHub Account</h2>
            
            <div className="flex gap-4 mb-6">
              <button
                onClick={() => setAuthType('pat')}
                className={`flex-1 py-3 px-6 rounded-lg font-semibold transition ${
                  authType === 'pat'
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/5 text-white/60 hover:bg-white/10'
                }`}
              >
                Personal Access Token
              </button>
              <button
                onClick={() => setAuthType('oauth')}
                className={`flex-1 py-3 px-6 rounded-lg font-semibold transition ${
                  authType === 'oauth'
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/5 text-white/60 hover:bg-white/10'
                }`}
              >
                OAuth App
              </button>
            </div>

            {authType === 'pat' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-white mb-2 font-medium">Personal Access Token</label>
                  <input
                    type="password"
                    value={pat}
                    onChange={(e) => setPat(e.target.value)}
                    placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-white mb-2 font-medium">Client ID</label>
                  <input
                    type="text"
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    placeholder="Iv1.xxxxxxxxxxxxxxxx"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-white mb-2 font-medium">Client Secret</label>
                  <input
                    type="password"
                    value={clientSecret}
                    onChange={(e) => setClientSecret(e.target.value)}
                    placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-200">
                {error}
              </div>
            )}

            <button
              onClick={connectGithub}
              disabled={isConnecting || (authType === 'pat' ? !pat : !clientId || !clientSecret)}
              className="w-full mt-6 py-3 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center"
            >
              {isConnecting ? (
                <>
                  <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Github className="w-5 h-5 mr-2" />
                  Connect GitHub
                </>
              )}
            </button>
          </div>
        )}

        {step === 'repos' && (
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">Select Repositories</h2>
                <p className="text-purple-300 mt-1">Owner: {user?.login}</p>
              </div>
              <button
                onClick={fetchRepositories}
                className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition"
              >
                <RefreshCw className="w-5 h-5 text-white" />
              </button>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <RefreshCw className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-4" />
                <p className="text-white/60">Loading repositories...</p>
              </div>
            ) : (
              <>
                <div className="space-y-2 max-h-96 overflow-y-auto mb-6">
                  {repos.map((repo) => (
                    <div
                      key={repo.id}
                      onClick={() => toggleRepoSelection(repo.id)}
                      className={`p-4 rounded-lg border cursor-pointer transition ${
                        selectedRepos.has(repo.id)
                          ? 'bg-purple-600/30 border-purple-500'
                          : 'bg-white/5 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-white font-semibold">{repo.name}</h3>
                          <p className="text-white/60 text-sm">{repo.description || 'No description'}</p>
                        </div>
                        {selectedRepos.has(repo.id) && (
                          <Check className="w-5 h-5 text-green-400" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={configureRepositories}
                  disabled={selectedRepos.size === 0 || loading}
                  className="w-full py-3 px-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center"
                >
                  <Settings className="w-5 h-5 mr-2" />
                  Configure {selectedRepos.size} Repository{selectedRepos.size !== 1 ? 's' : ''}
                </button>
              </>
            )}
          </div>
        )}

        {step === 'configured' && (
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-white/20">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Configured Repositories</h2>
              <div className="flex items-center gap-2 text-green-400">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm">Active</span>
              </div>
            </div>

            <div className="space-y-4">
              {configuredRepos.map((repo) => (
                <div key={repo.id} className="bg-white/5 rounded-lg p-6 border border-white/10">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-white font-semibold text-lg">{repo.name}</h3>
                      <p className="text-white/60 text-sm mt-1">{repo.fullName}</p>
                    </div>
                    <div className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-semibold">
                      Monitoring
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="bg-white/5 rounded-lg p-3">
                      <GitPullRequest className="w-5 h-5 text-purple-400 mx-auto mb-1" />
                      <p className="text-white/40 text-xs">PRs Reviewed</p>
                      <p className="text-white font-semibold">{repo.prsReviewed || 0}</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3">
                      <FileText className="w-5 h-5 text-blue-400 mx-auto mb-1" />
                      <p className="text-white/40 text-xs">Comments</p>
                      <p className="text-white font-semibold">{repo.commentsAdded || 0}</p>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3">
                      <Check className="w-5 h-5 text-green-400 mx-auto mb-1" />
                      <p className="text-white/40 text-xs">Status</p>
                      <p className="text-white font-semibold">Active</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 p-4 bg-blue-500/20 border border-blue-500/50 rounded-lg">
              <p className="text-blue-200 text-sm">
                ✨ AI Review Agent is now monitoring your repositories. When a new PR is created, 
                the agent will automatically review the code, analyze changes, and add comments with the label "AIReviewAgent".
              </p>
            </div>

            <button
              onClick={() => {
                setStep('repos');
                setSelectedRepos(new Set());
              }}
              className="w-full mt-4 py-3 px-6 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-lg transition"
            >
              Configure More Repositories
            </button>
          </div>
        )}
      </div>
    </div>
  );
}