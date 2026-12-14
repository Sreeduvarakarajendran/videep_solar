import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';

const buildId = '48149646-54d3-4291-8e49-34b12e247e47';
const token = 'mdaWxyAWvlsXZ2hqt3H-F8IeM-Za1J4CTcUd4niY';

function checkStatus() {
  return new Promise((resolve, reject) => {
    const query = JSON.stringify({
      query: `
        query {
          builds {
            byId(buildId: "${buildId}") {
              id
              status
              platform
              appVersion
              appBuildVersion
              artifacts {
                buildUrl
              }
              error {
                message
                errorCode
              }
            }
          }
        }
      `
    });

    const req = https.request({
      hostname: 'api.expo.dev',
      path: '/graphql',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      }
    }, res => {
      let b = '';
      res.on('data', d => b += d);
      res.on('end', () => {
        try {
          const json = JSON.parse(b);
          resolve(json?.data?.builds?.byId);
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.write(query);
    req.end();
  });
}

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);
    const get = (targetUrl) => {
      https.get(targetUrl, res => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          get(res.headers.location);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`Failed to download: status ${res.statusCode}`));
          return;
        }
        res.pipe(file);
        file.on('finish', () => {
          file.close(resolve);
        });
      }).on('error', err => {
        fs.unlink(destPath, () => {});
        reject(err);
      });
    };
    get(url);
  });
}

async function main() {
  console.log(`Monitoring EAS Build ${buildId}...`);
  const startTime = Date.now();
  while (true) {
    try {
      const build = await checkStatus();
      const elapsed = Math.round((Date.now() - startTime) / 1000);
      console.log(`[${elapsed}s] Build status: ${build?.status}`);

      if (build?.status === 'FINISHED') {
        const buildUrl = build?.artifacts?.buildUrl;
        console.log(`Build completed successfully!`);
        console.log(`Artifact URL: ${buildUrl}`);

        const releaseDir = path.resolve('release');
        if (!fs.existsSync(releaseDir)) fs.mkdirSync(releaseDir, { recursive: true });

        const targetFile = path.join(releaseDir, 'videep-solar-mobile-v1.0.0-build3.aab');
        const defaultFile = path.join(releaseDir, 'videep-solar-mobile.aab');

        console.log(`Downloading AAB to ${targetFile}...`);
        await downloadFile(buildUrl, targetFile);
        fs.copyFileSync(targetFile, defaultFile);

        const stat = fs.statSync(targetFile);
        console.log(`Downloaded ${targetFile} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
        process.exit(0);
      } else if (build?.status === 'ERRORED') {
        console.error('Build failed on EAS:', build?.error);
        process.exit(1);
      } else if (build?.status === 'CANCELED') {
        console.error('Build was canceled on EAS');
        process.exit(1);
      }
    } catch (err) {
      console.error('Error polling EAS:', err.message);
    }
    await new Promise(r => setTimeout(r, 20000));
  }
}

main();
