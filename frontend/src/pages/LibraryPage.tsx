import { useCallback, useEffect, useState } from 'react';
import { Gamepad2, Plus, RefreshCw, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getApiErrorMessage } from '../api/http';
import {
  AddManualPayload,
  libraryApi,
  UpdateLibraryPayload,
} from '../api/library.api';
import { AddManualGameModal } from '../components/AddManualGameModal';
import { EditLibraryModal } from '../components/EditLibraryModal';
import { GameCard } from '../components/GameCard';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../contexts/AuthContext';
import {
  GAME_STATUS_LABELS,
  GameStatus,
  LibrarySortBy,
  LibrarySummary,
  UserGame,
} from '../types';

const INITIAL_SUMMARY: LibrarySummary = {
  totalGames: 0,
  backlog: 0,
  playing: 0,
  completed: 0,
  dropped: 0,
};

export function LibraryPage() {
  const { user } = useAuth();

  const [items, setItems] = useState<UserGame[]>([]);
  const [summary, setSummary] = useState<LibrarySummary>(INITIAL_SUMMARY);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [statusFilter, setStatusFilter] = useState<GameStatus | ''>('');
  const [minRating, setMinRating] = useState<number | ''>('');
  const [sortBy, setSortBy] = useState<LibrarySortBy>('RECENT');
  const [search, setSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editingEntry, setEditingEntry] = useState<UserGame | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await libraryApi.list({
        status: statusFilter,
        minRating,
        sortBy,
        search,
        page,
        limit: 12,
      });
      setItems(res.items);
      setSummary(res.summary);
      setTotalPages(res.meta.totalPages);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erro ao carregar sua biblioteca.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, minRating, sortBy, search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLibrary();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadLibrary]);

  const handleSyncSteam = async () => {
    setSyncing(true);
    setError(null);
    setFeedback(null);
    try {
      const result = await libraryApi.syncSteam();
      setFeedback(
        `Sincronização concluída: ${result.imported} importado(s), ${result.updated} atualizado(s) (total: ${result.total} jogos).`,
      );
      setPage(1);
      await loadLibrary();
    } catch (err) {
      setError(
        getApiErrorMessage(err, 'Erro ao sincronizar biblioteca com a Steam.'),
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleAddManual = async (payload: AddManualPayload) => {
    await libraryApi.addManual(payload);
    setFeedback(`"${payload.title}" foi adicionado à sua biblioteca.`);
    setPage(1);
    await loadLibrary();
  };

  const handleUpdateEntry = async (
    id: string,
    payload: UpdateLibraryPayload,
  ) => {
    await libraryApi.update(id, payload);
    setFeedback('Jogo atualizado com sucesso.');
    await loadLibrary();
  };

  const handleDeleteEntry = async (entry: UserGame) => {
    if (!window.confirm(`Remover "${entry.game.title}" da sua biblioteca?`)) {
      return;
    }
    setError(null);
    try {
      await libraryApi.remove(entry.id);
      setFeedback(`"${entry.game.title}" removido da biblioteca.`);
      await loadLibrary();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erro ao remover o jogo.'));
    }
  };

  const selectStatusCard = (next: GameStatus | '') => {
    setStatusFilter(next);
    setPage(1);
  };

  return (
    <div className="app-shell">
      <Navbar />

      <main className="main-content">
        <div className="container">
          <div className="page-header">
            <div className="page-title">
              <h1>Minha Biblioteca</h1>
              <p>
                Organize seu backlog, atribua notas em estrelas e registre suas
                reviews.
              </p>
            </div>

            <div className="header-actions">
              {user?.steamId ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleSyncSteam}
                  disabled={syncing}
                >
                  <RefreshCw size={16} className={syncing ? 'spin' : ''} />
                  {syncing ? 'Sincronizando...' : 'Sincronizar Steam'}
                </button>
              ) : (
                <Link to="/profile" className="btn btn-secondary">
                  Vincular Conta Steam
                </Link>
              )}

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowAddModal(true)}
              >
                <Plus size={16} />
                Adicionar Jogo
              </button>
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

          {/* Resumo por Status */}
          <section className="stats-grid">
            <button
              type="button"
              className={`stat-card ${statusFilter === '' ? 'active' : ''}`}
              onClick={() => selectStatusCard('')}
            >
              <div className="stat-label">Total</div>
              <div className="stat-value">{summary.totalGames}</div>
            </button>
            <button
              type="button"
              className={`stat-card ${statusFilter === 'PLAYING' ? 'active' : ''}`}
              onClick={() => selectStatusCard('PLAYING')}
            >
              <div className="stat-label">Jogando</div>
              <div className="stat-value">{summary.playing}</div>
            </button>
            <button
              type="button"
              className={`stat-card ${statusFilter === 'COMPLETED' ? 'active' : ''}`}
              onClick={() => selectStatusCard('COMPLETED')}
            >
              <div className="stat-label">Zerados</div>
              <div className="stat-value">{summary.completed}</div>
            </button>
            <button
              type="button"
              className={`stat-card ${statusFilter === 'BACKLOG' ? 'active' : ''}`}
              onClick={() => selectStatusCard('BACKLOG')}
            >
              <div className="stat-label">Backlog</div>
              <div className="stat-value">{summary.backlog}</div>
            </button>
            <button
              type="button"
              className={`stat-card ${statusFilter === 'DROPPED' ? 'active' : ''}`}
              onClick={() => selectStatusCard('DROPPED')}
            >
              <div className="stat-label">Dropados</div>
              <div className="stat-value">{summary.dropped}</div>
            </button>
          </section>

          {/* Barra de Filtros */}
          <section className="filters-bar">
            <div className="search-input-wrap">
              <Search size={16} />
              <input
                type="text"
                className="input"
                placeholder="Buscar jogo pelo nome..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <select
              className="select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as GameStatus | '');
                setPage(1);
              }}
            >
              <option value="">Todos os status</option>
              {(
                ['BACKLOG', 'PLAYING', 'COMPLETED', 'DROPPED'] as GameStatus[]
              ).map((s) => (
                <option key={s} value={s}>
                  {GAME_STATUS_LABELS[s]}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value ? Number(e.target.value) : '');
                setPage(1);
              }}
            >
              <option value="">Qualquer nota</option>
              <option value="5">5 estrelas</option>
              <option value="4">4+ estrelas</option>
              <option value="3">3+ estrelas</option>
              <option value="2">2+ estrelas</option>
              <option value="1">1+ estrela</option>
            </select>

            <select
              className="select"
              aria-label="Ordenar por horas jogadas"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as LibrarySortBy);
                setPage(1);
              }}
            >
              <option value="RECENT">Mais recentes</option>
              <option value="PLAYTIME_DESC">Mais jogados (horas)</option>
              <option value="PLAYTIME_ASC">Menos jogados (horas)</option>
            </select>
          </section>

          {/* Lista de Jogos */}
          {loading ? (
            <div className="empty-state">
              <p>Carregando biblioteca...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="empty-state">
              <Gamepad2 size={40} color="var(--purple-soft)" />
              <h2>Nenhum jogo encontrado</h2>
              <p>
                {user?.steamId
                  ? 'Sincronize sua biblioteca da Steam ou adicione um jogo manualmente para começar.'
                  : 'Vincule sua conta Steam no Perfil ou adicione seu primeiro jogo manualmente.'}
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowAddModal(true)}
              >
                <Plus size={16} />
                Adicionar Primeiro Jogo
              </button>
            </div>
          ) : (
            <>
              <section className="games-grid">
                {items.map((entry) => (
                  <GameCard
                    key={entry.id}
                    entry={entry}
                    onEdit={setEditingEntry}
                    onDelete={handleDeleteEntry}
                  />
                ))}
              </section>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Anterior
                  </button>
                  <span>
                    Página {page} de {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Próxima
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {editingEntry && (
        <EditLibraryModal
          entry={editingEntry}
          onClose={() => setEditingEntry(null)}
          onSave={handleUpdateEntry}
        />
      )}

      {showAddModal && (
        <AddManualGameModal
          onClose={() => setShowAddModal(false)}
          onCreate={handleAddManual}
        />
      )}
    </div>
  );
}
