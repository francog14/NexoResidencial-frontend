import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir:'./e2e',
  workers:1,
  timeout:45000,
  expect:{timeout:10000},
  use:{
    baseURL:'http://127.0.0.1:8080',
    channel:'chrome',
    headless:true,
    serviceWorkers:'block'
  }
});
