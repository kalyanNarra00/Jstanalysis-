import { Trash2 } from 'lucide-react';

export default function TradeTable({ trades, onDelete, loading }) {
  if (loading) return <div className="text-center py-8 text-gray-500">Loading trades...</div>;
  if (trades.length === 0) return <div className="text-center py-8 text-gray-500">No trades recorded yet</div>;

  return (
    <div className="bg-white rounded shadow overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Asset</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Entry</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Exit</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Size</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">P&L</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {trades.map(trade => (
              <tr key={trade.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm font-medium text-gray-900">{trade.asset}</td>
                <td className="px-4 py-3 text-sm text-gray-600">${trade.entry_price.toFixed(2)}</td>
                <td className="px-4 py-3 text-sm text-gray-600">${trade.exit_price.toFixed(2)}</td>
                <td className="px-4 py-3 text-sm text-gray-600">{trade.position_size}</td>
                <td className={`px-4 py-3 text-sm font-medium ${trade.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ${trade.pnl.toFixed(2)}
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">{new Date(trade.entry_date).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-sm"><button onClick={() => onDelete(trade.id)} className="text-red-600 hover:text-red-800"><Trash2 size={16} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
