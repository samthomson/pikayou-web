export default function Index() {
  console.log('✅ NEW INDEX PAGE LOADED');
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
      <div className="text-center text-white">
        <h1 className="text-6xl font-bold mb-4">
          🔐 Blockcrypt DM
        </h1>
        <p className="text-2xl">
          Plausibly Deniable Messaging on Nostr
        </p>
        <p className="text-sm mt-4 opacity-75">
          Full UI coming in next commit...
        </p>
      </div>
    </div>
  );
}
