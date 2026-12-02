import { FormEvent, useState } from 'react';
import { Link2, Unlink, User as UserIcon } from 'lucide-react';
import { getApiErrorMessage } from '../api/http';
import { usersApi } from '../api/users.api';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';

export function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [steamInput, setSteamInput] = useState(user?.steamId ?? '');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleLinkSteam = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setLoading(true);

    try {
      const updated = await usersApi.linkSteam(steamInput);
      updateUser(updated);
      setSteamInput(updated.steamId ?? '');
      setFeedback(
        `Conta Steam "${updated.steamPersonaName ?? updated.steamId}" vinculada com sucesso!`,
      );
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Não foi possível vincular a conta Steam.'),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUnlinkSteam = async () => {
    setError(null);
    setFeedback(null);
    setLoading(true);

    try {
      const updated = await usersApi.unlinkSteam();
      updateUser(updated);
      setSteamInput('');
      setFeedback('Conta Steam desvinculada com sucesso.');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erro ao desvincular conta Steam.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="main-content">
        <div className="container">
          <div className="page-header">
            <div className="page-title">
              <h1>Perfil & Integração Steam</h1>
              <p>Gerencie sua conta GameVault e conecte seu perfil Steam.</p>
            </div>
          </div>

          {feedback && (
            <div className="alert" style={{ marginBottom: 16 }}>
              {feedback}
            </div>
          )}
          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              {error}
            </div>
          )}

          <div className="profile-grid">
            <section className="panel-card">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserIcon size={20} color="var(--purple-soft)" />
                Dados da Conta
              </h2>

              <div className="field">
                <label>Nome</label>
                <input
                  className="input"
                  value={user?.name ?? ''}
                  disabled
                  readOnly
                />
              </div>

              <div className="field">
                <label>E-mail</label>
                <input
                  className="input"
                  value={user?.email ?? ''}
                  disabled
                  readOnly
                />
              </div>
            </section>

            <section className="panel-card">
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Link2 size={20} color="var(--purple-soft)" />
                Conta Steam
              </h2>

              {user?.steamId && (
                <div className="steam-profile-box">
                  {user.steamAvatarUrl && (
                    <img
                      src={user.steamAvatarUrl}
                      alt={user.steamPersonaName ?? 'Steam Avatar'}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>
                      {user.steamPersonaName ?? 'Perfil Steam'}
                    </div>
                    <div
                      style={{
                        fontSize: '0.82rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      SteamID64: {user.steamId}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleUnlinkSteam}
                    disabled={loading}
                  >
                    <Unlink size={14} />
                    Desvincular
                  </button>
                </div>
              )}

              <form
                onSubmit={handleLinkSteam}
                style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div className="field">
                  <label htmlFor="steam-input">
                    SteamID64, URL do Perfil ou Vanity Name
                  </label>
                  <input
                    id="steam-input"
                    type="text"
                    className="input"
                    placeholder="Ex: https://steamcommunity.com/id/seu_nick"
                    value={steamInput}
                    onChange={(e) => setSteamInput(e.target.value)}
                    required
                  />
                </div>

                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Dica: para importar seus jogos, deixe os{' '}
                  <strong>Detalhes dos jogos</strong> do seu perfil Steam
                  definidos como <strong>Públicos</strong>.
                </p>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                >
                  <Link2 size={16} />
                  {loading
                    ? 'Validando na Steam...'
                    : user?.steamId
                      ? 'Atualizar Conta Steam'
                      : 'Vincular Conta Steam'}
                </button>
              </form>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
