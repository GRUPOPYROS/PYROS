import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./test/e2e', timeout:45000, workers:1,
  reporter:'list', use:{baseURL:'http://127.0.0.1:4173',trace:'retain-on-failure'},
  projects:[
    {name:'escritorio',use:{viewport:{width:1440,height:900}}},
    {name:'tablet',use:{viewport:{width:1180,height:820},hasTouch:true,deviceScaleFactor:1}}
  ],
  webServer:{command:'node scripts/servir.mjs',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI}
});
