import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PenTool, Users, Zap, Shield } from 'lucide-react';
import { useState } from 'react';
import { useLocation } from 'wouter';

export default function Landing() {
  const [roomCode, setRoomCode] = useState('');
  const [, navigate] = useLocation();

  const handleLogin = () => {
    window.location.href = '/api/login';
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (roomCode.trim()) {
      navigate(`/room/${roomCode.trim().toUpperCase()}`);
    }
  };

  const handleCreateRoom = () => {
    // First need to login to create a room
    window.location.href = '/api/login';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-blue-900">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <PenTool className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-primary">CollabBoard</h1>
          </div>
          <Button onClick={handleLogin} data-testid="button-login">
            Sign In
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Collaborate in Real-Time
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Create, draw, and collaborate on a shared whiteboard with your team. 
            Real-time updates, powerful drawing tools, and seamless collaboration.
          </p>
          
          {/* Action Cards */}
          <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
            {/* Join Room */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Join a Room</CardTitle>
                <CardDescription>
                  Enter a room code to join an existing whiteboard session
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleJoinRoom} className="space-y-4">
                  <div>
                    <Label htmlFor="roomCode">Room Code</Label>
                    <Input
                      id="roomCode"
                      placeholder="Enter room code"
                      value={roomCode}
                      onChange={(e) => setRoomCode(e.target.value)}
                      className="text-center font-mono uppercase"
                      maxLength={10}
                      data-testid="input-room-code"
                    />
                  </div>
                  <Button type="submit" className="w-full" data-testid="button-join-room">
                    Join Room
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Create Room */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Create New Room</CardTitle>
                <CardDescription>
                  Start a new whiteboard session and invite collaborators
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Sign in to create your own collaborative whiteboard
                  </p>
                  <Button onClick={handleCreateRoom} className="w-full" data-testid="button-create-room">
                    Sign In to Create
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mt-16">
          <div className="text-center">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Real-time Collaboration</h3>
            <p className="text-muted-foreground">
              See live cursors and changes as your team works together
            </p>
          </div>
          
          <div className="text-center">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Zap className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Powerful Tools</h3>
            <p className="text-muted-foreground">
              Draw, create shapes, add text with professional-grade tools
            </p>
          </div>
          
          <div className="text-center">
            <div className="bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Secure & Private</h3>
            <p className="text-muted-foreground">
              Your sessions are protected with secure authentication
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
