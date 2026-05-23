import { useState, useEffect } from 'react';
import { useTrades } from '../hooks/useTrades';
import Header from '../components/Header';
import TradeTable from '../components/TradeTable';

export default function TradeEntry() {
  const { createTrade, removeTrade, trades, loading, getTrades } = useTrades();
  const [formData, setFormData] = useState({
    asset: '',
    assetType: 'stock',
    entryPrice: '',
    exitPrice: '',
    positionSize: '',
    entryDate: '',
    exitDate: '',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    getTrades();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.asset || !formData.entryPrice || !formData.exitPrice) {
      alert('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    const success = await createTrade({
      ...formData,
      entryPrice: parseFloat(formData.entryPrice),
      exitPrice: parseFloat(formData.exitPrice),
      positionSize: parseFloat(formData.positionSize) || 1
    });

    if (success) {
      setFormData({
        asset: '',
        assetType: 'stock',
        entryPrice: '',
        exitPrice: '',
        positionSize: '',
        entryDate: '',
        exitDate: '',
        notes: ''
      });
      alert('Trade created successfully!');
    } else {
      alert('Failed to create trade');
    }
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h2 className="text-2xl font-bold mb-6">Record Trade</h2>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded shadow">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Asset *</label>
                  <input type="text" name="asset" value={formData.asset} onChange={handleChange} placeholder="AAPL" className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Asset Type</label>
                  <select name="assetType" value={formData.assetType} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="stock">Stock</option>
                    <option value="forex">Forex</option>
                    <option value="futures">Futures</option>
                    <option value="options">Options</option>
                    <option value="crypto">Crypto</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Entry Price *</label>
                  <input type="number" name="entryPrice" value={formData.entryPrice} onChange={handleChange} step="0.01" className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Exit Price *</label>
                  <input type="number" name="exitPrice" value={formData.exitPrice} onChange={handleChange} step="0.01" className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Position Size</label>
                  <input type="number" name="positionSize" value={formData.positionSize} onChange={handleChange} step="0.01" className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Entry Date</label>
                  <input type="date" name="entryDate" value={formData.entryDate} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Exit Date</label>
                  <input type="date" name="exitDate" value={formData.exitDate} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                  <textarea name="notes" value={formData.notes} onChange={handleChange} rows="3" className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
                </div>
                <button type="submit" disabled={isSubmitting} className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 font-medium">
                  {isSubmitting ? 'Submitting...' : 'Record Trade'}
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-2">
            <TradeTable trades={trades} onDelete={removeTrade} loading={loading} />
          </div>
        </div>
      </div>
    </div>
  );
}
