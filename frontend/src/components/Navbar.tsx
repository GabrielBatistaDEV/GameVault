import { Gamepad2, Library, LogOut, User as UserIcon } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-icon">
            <Gamepad2 size={20} />
          </span>
          <span>GameVault</span>
        </NavLink>

        <nav className="nav-links">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Library size={16} />
            Biblioteca
          </NavLink>
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <UserIcon size={16} />
            Perfil & Steam
          </NavLink>
        </nav>

        <div className="nav-user">
          {user && (
            <div className="user-chip">
              {user.steamAvatarUrl ? (
                <img
                  src={user.steamAvatarUrl}
                  alt={user.name}
                  className="user-avatar"
                />
              ) : (
                <span className="user-avatar">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              )}
              <span>{user.steamPersonaName || user.name}</span>
            </div>
          )}

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleLogout}
            title="Sair"
          >
            <LogOut size={15} />
            Sair
          </button>
        </div>
      </div>
    </header>
  );
}
