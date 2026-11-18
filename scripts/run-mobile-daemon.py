import pty
import os
import sys
import time
import signal

# Free port 8081 first
os.system('lsof -ti :8081 | xargs kill -9 2>/dev/null || true')

master, slave = pty.openpty()
pid = os.fork()

if pid == 0:
    os.close(master)
    os.setsid()
    os.dup2(slave, 0)
    os.dup2(slave, 1)
    os.dup2(slave, 2)
    os.close(slave)
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    mobile_root = os.path.join(root, 'mobile-app')
    os.chdir(mobile_root)
    env = os.environ.copy()
    env['EXPO_NO_TELEMETRY'] = '1'
    if 'ELECTRON_RUN_AS_NODE' in env:
        del env['ELECTRON_RUN_AS_NODE']
    os.execvpe('node', ['node', './node_modules/.bin/expo', 'start', '--port', '8081'], env)
else:
    os.close(slave)
    signal.signal(signal.SIGINT, lambda s, f: os.kill(pid, signal.SIGTERM))
    signal.signal(signal.SIGTERM, lambda s, f: os.kill(pid, signal.SIGTERM))
    while True:
        try:
            data = os.read(master, 1024)
            if data:
                sys.stdout.buffer.write(data)
                sys.stdout.buffer.flush()
            else:
                break
        except OSError:
            break
