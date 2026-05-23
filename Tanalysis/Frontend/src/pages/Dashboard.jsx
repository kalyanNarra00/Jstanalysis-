import Header from '../components/Header';

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-gray-600">Select a feature from navigation to begin.</p>
      </div>
    </div>
  );
}
