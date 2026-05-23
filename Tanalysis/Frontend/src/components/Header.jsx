import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { setAccounts, addAccount, setCurrentAccountId } from '../modules/Auth/slices/authSlice';
import { accountsAPI } from '../api/accounts';
import { ChevronDown } from 'lucide-react';

export default function Header() {
  const { user, logout } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { accounts, currentAccountId } = useSelector(state => state.auth);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNewAccount, setShowNewAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const data = await accountsAPI.getUserAccounts();
      dispatch(setAccounts(data));
      if (data.length > 0 && !currentAccountId) {
        dispatch(setCurrentAccountId(data[0].id));
      }
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
    }
  };

  const handleCreateAccount = async () => {
    if (!newAccountName.trim()) return;
    setLoading(true);
    try {
      const account = await accountsAPI.createAccount(newAccountName, 'demo');
      dispatch(addAccount(account));
      dispatch(setCurrentAccountId(account.id));
      setNewAccountName('');
      setShowNewAccount(false);
    } catch (error) {
      console.error('Failed to create account:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const currentAccount = accounts.find(a => a.id === currentAccountId);

  return (
    <div className="bg-white shadow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-gray-900">TradeQut</h1>

            <div className="relative">
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded hover:bg-gray-200 transition"
              >
                <span className="font-medium text-sm">{currentAccount?.account_name || 'Select Account'}</span>
                <ChevronDown size={16} />
              </button>

              {showDropdown && (
                <div className="absolute left-0 mt-2 w-48 bg-white border border-gray-200 rounded shadow-lg z-10">
                  {accounts.map(account => (
                    <button
                      key={account.id}
                      onClick={() => {
                        dispatch(setCurrentAccountId(account.id));
                        setShowDropdown(false);
                      }}
                      className={`block w-full text-left px-4 py-2 hover:bg-gray-50 ${
                        account.id === currentAccountId ? 'bg-blue-50 text-blue-700' : ''
                      }`}
                    >
                      {account.account_name}
                    </button>
                  ))}
                  <button
                    onClick={() => setShowNewAccount(true)}
                    className="block w-full text-left px-4 py-2 text-blue-600 hover:bg-gray-50 border-t"
                  >
                    + New Account
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-gray-700 text-sm">{user?.email}</span>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition text-sm"
            >
              Logout
            </button>
          </div>
        </div>

        {showNewAccount && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20">
            <div className="bg-white p-6 rounded shadow-lg max-w-sm w-full mx-4">
              <h2 className="text-lg font-bold mb-4">Create New Account</h2>
              <input
                type="text"
                placeholder="Account name"
                value={newAccountName}
                onChange={(e) => setNewAccountName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded mb-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setShowNewAccount(false)}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateAccount}
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
