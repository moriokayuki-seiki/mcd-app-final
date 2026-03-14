import React, { useState, useEffect } from 'react';
import { Trash2, Utensils, Loader2, AlertCircle, X, RefreshCcw } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, onSnapshot, deleteDoc, serverTimestamp } from 'firebase/firestore';

// --- 【重要】ここに自分のFirebase設定を貼り付けてください ---
const firebaseConfig = {
  apiKey: "AIzaSyDUCZeue6FcTksjV2_bAH17KUqohu_rqF8",
  authDomain: "macpro-297a7.firebaseapp.com",
  projectId: "macpro-297a7",
  storageBucket: "macpro-297a7.firebasestorage.app",
  messagingSenderId: "604433562519",
  appId: "1:604433562519:web:a95805a4b73305e71122d2"
};

// Firebaseの初期化
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

function App() {
  const [user, setUser] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', image: '🍔' });
  const [showAddForm, setShowAddForm] = useState(false);

  // 1. 匿名ログイン処理
  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (e) {
        console.error("Auth Error:", e);
        if (e.code === 'auth/configuration-not-found') {
          setError("firebase_auth_config");
        } else {
          setError("認証エラーが発生しました。");
        }
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  // 2. データの取得（リアルタイム）
  useEffect(() => {
    if (!user) return;
    const colRef = collection(db, 'recommendations');
    const unsubscribe = onSnapshot(colRef, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecommendations(items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      setLoading(false);
    }, (err) => {
      console.error("Firestore Error:", err);
      setError("データの読み取りに失敗しました。ルールを確認してください。");
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  const handleAdd = async () => {
    if (!user || !editForm.name.trim()) return;
    try {
      const docId = Date.now().toString();
      await setDoc(doc(db, 'recommendations', docId), {
        ...editForm,
        createdAt: serverTimestamp(),
        author: user.uid
      });
      setShowAddForm(false);
      setEditForm({ name: '', description: '', image: '🍔' });
    } catch (e) {
      alert("保存に失敗しました。");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, 'recommendations', id));
    } catch (e) {
      console.error("Delete Error:", e);
    }
  };

  if (error === "firebase_auth_config") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-yellow-50 p-6 text-center">
        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md border-2 border-yellow-200">
          <AlertCircle className="text-yellow-600 w-12 h-12 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-4">匿名ログインが無効です</h2>
          <p className="text-sm text-gray-600 mb-6">FirebaseコンソールのAuthentication設定で「匿名」を有効にしてください。</p>
          <button onClick={() => window.location.reload()} className="w-full bg-[#DA291C] text-white py-3 rounded-full font-bold">設定したので再読み込みする</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-[#DA291C] text-white py-6 shadow-md sticky top-0 z-40">
        <div className="container mx-auto px-4 flex flex-col items-center">
          <Utensils className="text-[#FFC72C] w-8 h-8 mb-2" />
          <h1 className="text-2xl font-black italic uppercase">I'm lovin' it Shared</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex justify-between items-center mb-8">
          <h2 className="font-bold border-l-4 border-[#DA291C] pl-3">おすすめリスト</h2>
          <button onClick={() => setShowAddForm(true)} className="bg-[#DA291C] text-white px-6 py-2 rounded-full font-bold shadow-lg">追加する</button>
        </div>

        {showAddForm && (
          <div className="bg-white p-6 rounded-2xl shadow-xl border-2 border-[#FFC72C] mb-8">
            <div className="grid gap-4">
              <input 
                type="text" placeholder="商品名" 
                className="border p-3 rounded-xl outline-none focus:border-red-500"
                value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})}
              />
              <textarea 
                placeholder="おすすめの理由" 
                className="border p-3 rounded-xl h-24"
                value={editForm.description} onChange={e => setEditForm({...editForm, description: e.target.value})}
              />
              <button onClick={handleAdd} className="bg-[#FFC72C] font-bold py-3 rounded-xl">保存する</button>
              <button onClick={() => setShowAddForm(false)} className="text-gray-400">キャンセル</button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-gray-400"><Loader2 className="animate-spin mx-auto" /></div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recommendations.map(item => (
              <div key={item.id} className="bg-white rounded-3xl overflow-hidden shadow-sm border group">
                <div className="h-32 bg-yellow-50 flex items-center justify-center text-6xl">{item.image}</div>
                <div className="p-5 relative">
                  <h4 className="font-bold">{item.name}</h4>
                  <p className="text-gray-600 text-sm mt-2">{item.description}</p>
                  <button onClick={() => handleDelete(item.id)} className="absolute top-5 right-5 text-gray-200 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 size={18}/>
                  </button>
                </div>
                <div className="h-1 bg-[#DA291C]"></div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
