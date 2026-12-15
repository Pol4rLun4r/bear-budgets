# [6.2.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v6.1.1...v6.2.0) (2026-12-15)


### Bug Fixes

* **budget:** recover when quotation ID is missing ([19cb260](https://github.com/Pol4rLun4r/bear-budgets/commit/19cb260e55f6caee537cb86cff1002d310a77d06))


### Features

* **budget:** improve saved budget actions and enable production devtools ([57c8d4e](https://github.com/Pol4rLun4r/bear-budgets/commit/57c8d4ec5bc1958355128964acbf06a8da2e8fa0))
* **orders:** persist and clear order filters ([249149e](https://github.com/Pol4rLun4r/bear-budgets/commit/249149e37edbb85b6dcf6ed9b9f3e706a05b2c18))

## [6.1.1](https://github.com/Pol4rLun4r/bear-budgets/compare/v6.1.0...v6.1.1) (2026-12-13)


### Bug Fixes

* **build:** keep Electron settings within rootDir ([56c25e8](https://github.com/Pol4rLun4r/bear-budgets/commit/56c25e83b6ba14279d918adf9ab353328fa84326))

# [6.1.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v6.0.0...v6.1.0) (2026-12-13)


### Bug Fixes

* **backups:** store backups in dedicated user data folder ([d7585ac](https://github.com/Pol4rLun4r/bear-budgets/commit/d7585acdef5cc45acbc6279ca9b9e067e8682276))
* **budget:** preserve quotation IDs when saving ([270d9dc](https://github.com/Pol4rLun4r/bear-budgets/commit/270d9dca8126789c3e0c31f007f81d8c2b29dd62))
* **changelog:** expand freight order labels ([084b1dc](https://github.com/Pol4rLun4r/bear-budgets/commit/084b1dc7d85b9a6e433ed5f1b24b039295f309bf))


### Features

* **budget:** allow reordering summary cards ([1a6c73f](https://github.com/Pol4rLun4r/bear-budgets/commit/1a6c73f7df936ea1eda1c42aa75dd46d16d76f2b))
* **budget:** control freight placement around markup ([8ff6830](https://github.com/Pol4rLun4r/bear-budgets/commit/8ff6830f2644f1a7f4a3276bebb8d2cee2dd1cbe))
* **budget:** customize the budget header workflow ([25e366a](https://github.com/Pol4rLun4r/bear-budgets/commit/25e366aead147e530073814be6a9bafdb2cbbbf9))
* **budget:** show copied fields in budget table ([34c831e](https://github.com/Pol4rLun4r/bear-budgets/commit/34c831e883c6498b1689b35f9c5fef266b939630))

# [6.0.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v5.1.1...v6.0.0) (2026-12-11)


* feat(database-transfer)!: enable encrypted cross-device migration ([2fe2a2e](https://github.com/Pol4rLun4r/bear-budgets/commit/2fe2a2eb5cd921feb27cd822ef0853e274c1244f))


### Bug Fixes

* **docs:** changelog fix ([4d2a0e3](https://github.com/Pol4rLun4r/bear-budgets/commit/4d2a0e382ca56226b5ad3d2d2ad66c0fb15e1c7d))
* **electron:** use default V8 startup snapshot ([67e22bf](https://github.com/Pol4rLun4r/bear-budgets/commit/67e22bfa1a7fbb53bdc290530696712a4f7cc28f))
* refine order and budget workflows ([f4ab406](https://github.com/Pol4rLun4r/bear-budgets/commit/f4ab406d6b8b1883c34336bd6f0eef40cab0a8c2))


### Features

* **app:** harden electron security and local backups ([f442c64](https://github.com/Pol4rLun4r/bear-budgets/commit/f442c64f2d4c66429af0517d870d28c2b515f855))
* **attachments:** add quotation attachment management ([34ce307](https://github.com/Pol4rLun4r/bear-budgets/commit/34ce307779ddfbf62361659ae3b8d2c1a89224ef))
* **attachments:** complete quotation attachment workflows ([cf73521](https://github.com/Pol4rLun4r/bear-budgets/commit/cf73521dba5f886bb4c14070488a8ae392ac5773))
* **budget:** improve creation and text imports ([7bbb655](https://github.com/Pol4rLun4r/bear-budgets/commit/7bbb65558b057e2bafc44c5cc96726e07656b433))
* **budget:** show linked orders for each budget ([94e915b](https://github.com/Pol4rLun4r/bear-budgets/commit/94e915bd0cf1346318158f331b0233447f19f62c))
* **data-sharing:** add supplier and brand sharing workflows ([800d39c](https://github.com/Pol4rLun4r/bear-budgets/commit/800d39c982411b3252ac2c7109100afa8cc4f6dd))
* **database:** encrypt local data at rest ([08eb247](https://github.com/Pol4rLun4r/bear-budgets/commit/08eb24778b7540a7067d3f1e4ffa087f1fbfca1c))
* **orders:** add order management and attachments ([2843737](https://github.com/Pol4rLun4r/bear-budgets/commit/2843737d71884a5ca8db892f54eb21f779abf380))
* **startup:** add rare startup afterimage ([a0dd7e0](https://github.com/Pol4rLun4r/bear-budgets/commit/a0dd7e0154662990ec4a055534cda52173e8af43))


### BREAKING CHANGES

* Cross-device migration now requires a password-protected .bbtransfer archive.

## [5.1.1](https://github.com/Pol4rLun4r/bear-budgets/compare/v5.1.0...v5.1.1) (2026-12-09)


### Bug Fixes

* **budget:** correct item form modal layout and settings categories ([1dcb8cb](https://github.com/Pol4rLun4r/bear-budgets/commit/1dcb8cb8ca9b4bf210e3db2d7d6e6a3071a0c02f))

# [5.1.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v5.0.0...v5.1.0) (2026-12-09)


### Bug Fixes

* **attachments:** reset drafts between creation flows ([2c4886d](https://github.com/Pol4rLun4r/bear-budgets/commit/2c4886d88fa22f375d3f79b1005cffaa536376a9))
* **db:** make supplier migrations idempotent ([82ada87](https://github.com/Pol4rLun4r/bear-budgets/commit/82ada87b7c31a0a89686beb9e725565332427a62))
* **workflows:** improve order and budget editing flows ([211d562](https://github.com/Pol4rLun4r/bear-budgets/commit/211d56256db5b8a55a03200e1dfecb2720ef9f7a))


### Features

* **app:** improve budget and order workflows ([a63878b](https://github.com/Pol4rLun4r/bear-budgets/commit/a63878b76d019641986c73c3937a55590e7b21be))
* **item-form:** refine responsive modal layout ([0da2277](https://github.com/Pol4rLun4r/bear-budgets/commit/0da22773467d1c0a692b36947d697fc0f27fe29f))
* **layout:** refine app shell and item form modal ([179b998](https://github.com/Pol4rLun4r/bear-budgets/commit/179b998ab00f55169bde331a1de31970e9dcf9eb))
* **orders:** add suppliers freight and email details ([f9ca0db](https://github.com/Pol4rLun4r/bear-budgets/commit/f9ca0db01e228dcf4ca92351c97b54395b2bc472))

# [5.0.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.25.1...v5.0.0) (2026-12-07)


* feat(database-transfer)!: enable encrypted cross-device migration ([2f3a1f7](https://github.com/Pol4rLun4r/bear-budgets/commit/2f3a1f7d8e340c26298b8a3f3d472948ec545ffd))


### Bug Fixes

* **electron:** use default V8 startup snapshot ([306883b](https://github.com/Pol4rLun4r/bear-budgets/commit/306883bc57723f8a1e3f6da94a193c03cf49e2f0))


### Features

* **app:** harden electron security and local backups ([ca5b6e1](https://github.com/Pol4rLun4r/bear-budgets/commit/ca5b6e14794a62b94e8714d90bf4a6543d654a4e))
* **attachments:** add quotation attachment management ([790809f](https://github.com/Pol4rLun4r/bear-budgets/commit/790809fa2baac0af70b19c56bfce8bd9c2042ff9))
* **attachments:** complete quotation attachment workflows ([c8822c1](https://github.com/Pol4rLun4r/bear-budgets/commit/c8822c1ab53c7d4df376f53e14a1a532169c8216))
* **database:** encrypt local data at rest ([9d62e9c](https://github.com/Pol4rLun4r/bear-budgets/commit/9d62e9ca0fa40ffb5db15cbcf428196d777f613a))
* **orders:** add order management and attachments ([353dbcc](https://github.com/Pol4rLun4r/bear-budgets/commit/353dbccfc30247f7dedfc4e5039cb6e9957f25bc))


### BREAKING CHANGES

* Cross-device migration now requires a password-protected .bbtransfer archive.

## [4.25.1](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.25.0...v4.25.1) (2026-12-04)


### Bug Fixes

* **budget:** improve quotation ID copying and duplication flow ([1b48713](https://github.com/Pol4rLun4r/bear-budgets/commit/1b4871306378549f8da2de32761803934fff76d8))
* **item-form:** show markup selected from price history ([0c3d106](https://github.com/Pol4rLun4r/bear-budgets/commit/0c3d106f5b0055babbce6e124512ba95dff2c384))
* **package:** name fix ([9cd742f](https://github.com/Pol4rLun4r/bear-budgets/commit/9cd742f9a673ce9e13f6396bd0e976a3a1cd7dc7))
* **pagination:** reset unfiltered lists after budget creation ([4b95ea0](https://github.com/Pol4rLun4r/bear-budgets/commit/4b95ea0ef7c2faaa721a9c4d270e6a1722e70cdb))

# [4.25.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.24.0...v4.25.0) (2026-12-03)


### Features

* **dashboard:** add optimized monthly analytics ([eec9678](https://github.com/Pol4rLun4r/bear-budgets/commit/eec96785f71411b930be9c675ff7eb2aa8bcb079))
* **pagination:** paginate item and quotation lists ([bfe521f](https://github.com/Pol4rLun4r/bear-budgets/commit/bfe521facd71075f113d895af88f97df866dcc7a))
* **settings:** reorganize settings navigation and panels ([0f5eac0](https://github.com/Pol4rLun4r/bear-budgets/commit/0f5eac0b5d985780c92b4c767d73dbf236a5c1e9))

# [4.24.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.23.0...v4.24.0) (2026-12-02)


### Bug Fixes

* **budget:** display selected brands in item rows ([a7bc6b7](https://github.com/Pol4rLun4r/bear-budgets/commit/a7bc6b7b50d7151266d141e1df1fd0a7df322098))


### Features

* **budget:** add persistent quotation freight ([a5150ef](https://github.com/Pol4rLun4r/bear-budgets/commit/a5150ef228b0b6adc63b9d42a3477c528f7c30b2))
* **budget:** add total cost summary card ([918bb8d](https://github.com/Pol4rLun4r/bear-budgets/commit/918bb8d81fbc8b993c0227b07d0701a79fffc81b))
* **item-form:** clean internal codes on demand ([44700cc](https://github.com/Pol4rLun4r/bear-budgets/commit/44700cc50b77a3b6a17326bac8d6c0adacd5a172))
* **settings:** add preview opt-in and risk warning ([3d90292](https://github.com/Pol4rLun4r/bear-budgets/commit/3d90292f193e3ccfa7886bfe47e6bcf06097bcbb))
* **ui:** add experimental dashboard and refine budget form ([1d82fbc](https://github.com/Pol4rLun4r/bear-budgets/commit/1d82fbc4cc545f4eacf83287e8ede0419862258e))

# [4.23.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.22.0...v4.23.0) (2026-12-01)


### Bug Fixes

* **budget:** detect brand changes when editing items ([e6ec82a](https://github.com/Pol4rLun4r/bear-budgets/commit/e6ec82aa047c0225469fca733dcd52af7bd83614))
* **budget:** show unit price without additions ([b992c6a](https://github.com/Pol4rLun4r/bear-budgets/commit/b992c6abc72ad803ed82128f6c2732cb1cde1314))


### Features

* **budget:** clear discounts in bulk ([748ec66](https://github.com/Pol4rLun4r/bear-budgets/commit/748ec667dc4204fa2199e4268a1ee6fe37f3ea81))
* **budget:** clear freight from selected items ([2fe9ad7](https://github.com/Pol4rLun4r/bear-budgets/commit/2fe9ad790c889a4bf5b0d1c9700f03f3b9235ac9))
* **budget:** copy import prompts from the list ([8916c81](https://github.com/Pol4rLun4r/bear-budgets/commit/8916c8184d40d71fe5692ca242e1166e9a628db1))
* **budget:** tailor summary cards to budget values ([a1c000f](https://github.com/Pol4rLun4r/bear-budgets/commit/a1c000f300289154985010561fd19a347b89314d))
* **search:** improve budget filters and loading feedback ([54b14f0](https://github.com/Pol4rLun4r/bear-budgets/commit/54b14f0edbbe0a955b636a0bb494f9e471d35526))

# [4.22.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.21.0...v4.22.0) (2026-11-30)


### Features

* **prompts:** add customizable import prompts ([4a9635b](https://github.com/Pol4rLun4r/bear-budgets/commit/4a9635bcc18cfea48d194a7dd91239104a672a72))

# [4.21.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.20.0...v4.21.0) (2026-11-29)


### Features

* **brands:** add brand management for item references ([b8a899b](https://github.com/Pol4rLun4r/bear-budgets/commit/b8a899b775cb1382e26b5882839afe230c4762bb))
* **budget:** add bulk brand assignment for items ([693e6e0](https://github.com/Pol4rLun4r/bear-budgets/commit/693e6e03c2f6eba484987ea205168d0695743cc4))
* **budget:** add customer shipping and quotation improvements ([1f0782d](https://github.com/Pol4rLun4r/bear-budgets/commit/1f0782db82ce3b86c17d0db61961372b92d5afeb))
* **budget:** add customizable quotation status aliases ([511ad10](https://github.com/Pol4rLun4r/bear-budgets/commit/511ad101221f466308cde4becb5cde5a2cf26d19))
* **budget:** add text-based item import ([7a0b374](https://github.com/Pol4rLun4r/bear-budgets/commit/7a0b374111775a4adf5761cba3876efb72ae5343))
* **budget:** display remaining margins after discounts ([16d2e95](https://github.com/Pol4rLun4r/bear-budgets/commit/16d2e95b9ba474ad36288b9388187f39fa629f8e))
* **changelog:** add release archive and draft previews ([2c8d64c](https://github.com/Pol4rLun4r/bear-budgets/commit/2c8d64cc4e04d9f74c88312c9b66073ebfa3b4ea))
* **changelog:** add standalone release notes website ([34047e8](https://github.com/Pol4rLun4r/bear-budgets/commit/34047e8bdc1b178b0ef96e9d93d62c18b0b8363c))
* **changelog:** load version-specific release notes in app ([2e54908](https://github.com/Pol4rLun4r/bear-budgets/commit/2e5490889634e89117dab5806e3174ccbd1b63af))
* **items:** add safe item reference deletion ([4d6d9dc](https://github.com/Pol4rLun4r/bear-budgets/commit/4d6d9dc02e53aba377f483ad5bda3a41cc7722e1))
* **quotation:** add quotation deletion with safe item value cleanup ([9313561](https://github.com/Pol4rLun4r/bear-budgets/commit/9313561a9154aa8258b2e63fe3f29189230795a4))
* **quotation:** add quotation duplication ([1cc751f](https://github.com/Pol4rLun4r/bear-budgets/commit/1cc751f2f4789fe4c084793b5c85286e014458be))
* **settings:** add configurable application scaling ([aee8368](https://github.com/Pol4rLun4r/bear-budgets/commit/aee836853a89f26215ed9780068525b2d19c0a55))

# [4.20.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.19.0...v4.20.0) (2026-11-27)


### Features

* **budget:** add fixed and percentage discounts to budget items ([9800674](https://github.com/Pol4rLun4r/bear-budgets/commit/98006744eb9b9acdcebc19511c7c90cc557072ed))
* **margins:** add customizable named markup shortcuts ([1bae2c7](https://github.com/Pol4rLun4r/bear-budgets/commit/1bae2c7060cc78614a921c2227ba2dfa5ad1387b))
* **settings:** add appearance preferences and improve budget interactions ([070f47d](https://github.com/Pol4rLun4r/bear-budgets/commit/070f47de09234e36702ad7b97edf0567c9c17eae))

# [4.19.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.18.0...v4.19.0) (2026-11-26)


### Features

* **budget:** add quotation status management and search filters ([7af6533](https://github.com/Pol4rLun4r/bear-budgets/commit/7af6533b5a285086bd8d78b34bcef1e316e1f3f7))

# [4.18.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.17.0...v4.18.0) (2026-11-25)


### Features

* **settings:** add configurable boarding display mode and improve value copying ([2161507](https://github.com/Pol4rLun4r/bear-budgets/commit/2161507170a7f23feeea5700c783d6498acff238))

# [4.17.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.16.1...v4.17.0) (2026-11-25)


### Features

* **budget:** add copyable summary cards ([9576a6a](https://github.com/Pol4rLun4r/bear-budgets/commit/9576a6a9a1a53170e287c80e8089a7f0d3444074))

## [4.16.1](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.16.0...v4.16.1) (2026-11-25)


### Bug Fixes

* **updater:** style ([4ab64d4](https://github.com/Pol4rLun4r/bear-budgets/commit/4ab64d4d65b1baf0cfd5d8088ee7f3957f91fd8c))

# [4.16.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.15.0...v4.16.0) (2026-11-25)


### Features

* **budget:** improve notes fields and list usability ([435c77b](https://github.com/Pol4rLun4r/bear-budgets/commit/435c77bf1da5a2c993ed78b8292d186dd64d2172))
* **updater:** add automatic application updates ([68c473c](https://github.com/Pol4rLun4r/bear-budgets/commit/68c473c4cb50116ee393823329cab125c312e3b4))

# [4.15.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.14.0...v4.15.0) (2026-11-24)


### Features

* **budget:** add bulk freight distribution and markup updates ([32cb01d](https://github.com/Pol4rLun4r/bear-budgets/commit/32cb01dd5b4974af6bc1e19927873a0d1dc02f28))
* **budget:** add item tagging and checkbox controls ([5923f8b](https://github.com/Pol4rLun4r/bear-budgets/commit/5923f8bd13706ffe0f9ef7f4ed46ce5f4989ef66))
* **budget:** enhance budget summary with detailed financial indicators ([7f63eda](https://github.com/Pol4rLun4r/bear-budgets/commit/7f63edae5d439847d5a0df90189917c9b35586e6))

# [4.14.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.13.0...v4.14.0) (2026-11-22)


### Features

* **budget:** improve item form step navigation ([ae1f39e](https://github.com/Pol4rLun4r/bear-budgets/commit/ae1f39e8c9a7c9fdeb2eb07ac681a2ca2dd66ffe))
* **settings:** add customizable application preferences ([1be2299](https://github.com/Pol4rLun4r/bear-budgets/commit/1be2299020c0298c757574b3556f0f704cdde468))

# [4.13.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.12.0...v4.13.0) (2026-11-19)


### Bug Fixes

* **budget:** improve search dropdown behavior ([14900c6](https://github.com/Pol4rLun4r/bear-budgets/commit/14900c65c9f917d861372db7894dc2e18de7f401))


### Features

* **budget:** add drag handles for item reordering ([3c1fe70](https://github.com/Pol4rLun4r/bear-budgets/commit/3c1fe702285a5fcdaddf7008bac0d44e4c775531))
* **item-reference:** redesign reference form layout and styling ([16be75e](https://github.com/Pol4rLun4r/bear-budgets/commit/16be75e3ed16fcdb4d5db8c72082199da2b8ca0e))

# [4.12.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.11.0...v4.12.0) (2026-11-13)


### Features

* **item-search:** support searching items by internal and manufacturer codes ([949a663](https://github.com/Pol4rLun4r/bear-budgets/commit/949a6630605ac1d74d06dd6a7051f004e9dbf72f))

# [4.11.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.10.0...v4.11.0) (2026-11-11)


### Features

* **budget:** add item values copy as formatted text ([0cefc09](https://github.com/Pol4rLun4r/bear-budgets/commit/0cefc0923ec6d9b6b75d19fb93a23ddd90501440))

# [4.10.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.9.0...v4.10.0) (2026-11-11)


### Features

* **changelog:** enhance update history with categories and detailed descriptions ([3e9a7ca](https://github.com/Pol4rLun4r/bear-budgets/commit/3e9a7ca188624f44cc01b1629d971cfa83cfdc05))

# [4.9.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.8.1...v4.9.0) (2026-11-10)


### Features

* **devTools:** add window dimensions inspector and update notifications ([b1702d5](https://github.com/Pol4rLun4r/bear-budgets/commit/b1702d5666a6ce2a7e7e2c7deb509bc935496cec))

## [4.8.1](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.8.0...v4.8.1) (2026-11-10)


### Bug Fixes

* **budget:** preserve decimal IPI input ([c3c6da0](https://github.com/Pol4rLun4r/bear-budgets/commit/c3c6da05da5d14311af1522e93295817ffadd830))

# [4.8.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.7.0...v4.8.0) (2026-11-08)


### Bug Fixes

* **database:** standardize timestamp formatting in repository queries ([6d952d6](https://github.com/Pol4rLun4r/bear-budgets/commit/6d952d6e1e01bc0d95806685a9488484b63d6309))


### Features

* **ui:** enhance date selection and table readability ([7a7cfce](https://github.com/Pol4rLun4r/bear-budgets/commit/7a7cfce40d790d6c5b0524e340efcd027bcb264b))

# [4.7.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.6.0...v4.7.0) (2026-11-03)


### Features

* **item:** support searching references by item codes ([1dbc62c](https://github.com/Pol4rLun4r/bear-budgets/commit/1dbc62c1862dcef3a889a0ab9e0943278a25a84d))

# [4.6.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.5.0...v4.6.0) (2026-11-03)


### Features

* **item-reference:** enable search by internal and manufacturer codes ([702479c](https://github.com/Pol4rLun4r/bear-budgets/commit/702479c98746ec181005c43a4d5f8a54f7a158b6))

# [4.5.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.4.0...v4.5.0) (2026-11-02)


### Features

* **budget:** highlight selected items in budget comparison ([8bc0eef](https://github.com/Pol4rLun4r/bear-budgets/commit/8bc0eefb270e3ddfc2f8b9321237c98fcfa2d8a6))

# [4.4.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.3.0...v4.4.0) (2026-11-02)


### Features

* **update:** add application changelog to sidebar ([8d7e0eb](https://github.com/Pol4rLun4r/bear-budgets/commit/8d7e0eb65045302b52821649add32cefc3cc002a))

# [4.3.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.2.0...v4.3.0) (2026-11-01)


### Features

* **updater:** add automatic application update system ([0031665](https://github.com/Pol4rLun4r/bear-budgets/commit/0031665588ec0f85a476113e9fed231d3ccb9020))

# [4.2.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.1.0...v4.2.0) (2026-11-01)


### Bug Fixes

* **item-reference:** normalize fields when updating references ([a195979](https://github.com/Pol4rLun4r/bear-budgets/commit/a19597919dd80087b8c4d2577da353ab58f650f9))


### Features

* **budget:** add item price history ([442f80c](https://github.com/Pol4rLun4r/bear-budgets/commit/442f80c06df5b1a2837c0e2d93a5ec20a7a99317))
* **items:** add item reference editing functionality ([ce7703b](https://github.com/Pol4rLun4r/bear-budgets/commit/ce7703b4091b87dac566a3c06c4fa1779a8df3f4))

# [4.1.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v4.0.0...v4.1.0) (2026-10-26)


### Features

* **layout:** display application version in sidebar header ([c8efb9c](https://github.com/Pol4rLun4r/bear-budgets/commit/c8efb9ce1ad9284a905548e7ac74e20bf29529bf))

# [4.0.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v3.5.0...v4.0.0) (2026-10-25)


* feat(items)!: migrate item management to Redux Toolkit Query ([32b2c4d](https://github.com/Pol4rLun4r/bear-budgets/commit/32b2c4d9c0f2c63c2d6e09a0a5ae127737bb2e31))


### Features

* **budgets:** improve item form workflow and delivery scheduling ([7359ee2](https://github.com/Pol4rLun4r/bear-budgets/commit/7359ee2c3130497f71b6c2c23e87ce651db66eb5))
* **inputs:** add reusable currency and percentage input ([090bd86](https://github.com/Pol4rLun4r/bear-budgets/commit/090bd86714ac2cfa2aa245cae02716a35bea4369))
* **item:** add delivery time to item values ([e6f9452](https://github.com/Pol4rLun4r/bear-budgets/commit/e6f94523c6bf9524febf7b223acbdd983a501dfa))
* **items:** add item details and price history view ([e8bdfc2](https://github.com/Pol4rLun4r/bear-budgets/commit/e8bdfc2799450a3932de8916e7c5ab3cc8455ba8))
* **items:** enable budget viewing and editing from item details ([30d9e1c](https://github.com/Pol4rLun4r/bear-budgets/commit/30d9e1c653912f755d4d0c453327e6be93b652f9))
* **quotation:** retrieve full quotation by item values ID ([276b4ea](https://github.com/Pol4rLun4r/bear-budgets/commit/276b4ea8fbccbbeefac3e23b550aefc2e2cc5f52))
* **repository:** add quotation link lookup by item value ([72edcc1](https://github.com/Pol4rLun4r/bear-budgets/commit/72edcc1bd218f66594c8a9204ca6ea29af0a6bc1))


### BREAKING CHANGES

* remove TanStack Query and migrate item data fetching to Redux Toolkit Query

# [3.5.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v3.4.0...v3.5.0) (2026-10-12)


### Features

* **budgets:** add unsaved changes confirmation when closing budget editor ([0e02f30](https://github.com/Pol4rLun4r/bear-budgets/commit/0e02f30d7b505d37570dfe4215c974206ccabb3d))

# [3.4.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v3.3.0...v3.4.0) (2026-10-12)


### Features

* **budget:** detect changes before saving budget edits ([1e51176](https://github.com/Pol4rLun4r/bear-budgets/commit/1e511765219ea6ac679f5961f1a35fbf42af47f4))

# [3.3.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v3.2.0...v3.3.0) (2026-10-05)


### Bug Fixes

* **quotation:** keep update timestamps synchronized ([9a53e98](https://github.com/Pol4rLun4r/bear-budgets/commit/9a53e98e67376abb37b2ddb519937c3cac6fa350))


### Features

* **spellcheck:** enable spelling suggestions and text editing actions ([7410c63](https://github.com/Pol4rLun4r/bear-budgets/commit/7410c63976ee52332da91af2207c190f2903f813))

# [3.2.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v3.1.0...v3.2.0) (2026-10-04)


### Bug Fixes

* **boarding:** prevent deselecting boarding mode ([6a43837](https://github.com/Pol4rLun4r/bear-budgets/commit/6a43837fd46b8150d3e7e072cd022ad56a36c96b))
* **budget:** close edit modal after saving quotation ([9e94112](https://github.com/Pol4rLun4r/bear-budgets/commit/9e941121beb17d5588c858c11ec8cd7a3c78ce48))
* **build:** correct Electron development scripts ([b826510](https://github.com/Pol4rLun4r/bear-budgets/commit/b8265109de7cecde77e03b0bdd13b3a47d909bd1))
* **items:** refresh items data after budget changes ([46af9f2](https://github.com/Pol4rLun4r/bear-budgets/commit/46af9f2b2e7aed20441f1028c7e23a3f3517e565))


### Features

* **budget:** add quotation editing and local item management ([63dd77b](https://github.com/Pol4rLun4r/bear-budgets/commit/63dd77b24e6cdb636c56cc954c0b136c4cc381fd))
* **quotation:** add full quotation update workflow ([de88e03](https://github.com/Pol4rLun4r/bear-budgets/commit/de88e0397a2864aeb64ddd9c577e7893d319e5ca))

# [3.1.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v3.0.0...v3.1.0) (2026-09-21)


### Features

* **framebar:** display app version in title ([7ab7dfe](https://github.com/Pol4rLun4r/bear-budgets/commit/7ab7dfe0a0b47170bd640a30a813fa3247402ed1))

# [3.0.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v2.1.0...v3.0.0) (2026-09-20)


### Bug Fixes

* **items:** handle boarding values and numeric copy normalization ([f7d7061](https://github.com/Pol4rLun4r/bear-budgets/commit/f7d70616707e12b173096d0614e134524e65b950))


### Features

* **boarding:** add synchronized boarding date inputs ([0a251ef](https://github.com/Pol4rLun4r/bear-budgets/commit/0a251ef5d190b7a5fef24c4c27877aa8fb91edf8))


### BREAKING CHANGES

* **boarding:** 'Boarding' field has been changed to only support the new formats

Databases prior to the new version will have the 'Boarding' field empty

# [2.1.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v2.0.2...v2.1.0) (2026-08-02)


### Bug Fixes

* **quotation:** preserve existing item references during line updates ([ddf5da1](https://github.com/Pol4rLun4r/bear-budgets/commit/ddf5da1ad5b8f68b54233afbad8ceb51628f7e98))


### Features

* **quotation:** add support for updating quotation lines ([2d8c7d9](https://github.com/Pol4rLun4r/bear-budgets/commit/2d8c7d99ae3ae1d0798de446a1624aa56089d4ef))
* **quotation:** support adding items to existing quotations ([e9ecfb5](https://github.com/Pol4rLun4r/bear-budgets/commit/e9ecfb5738293181c6c0be9c637d5bd8c9195651))
* **quotation:** sync item form updates with quotation service ([03ad049](https://github.com/Pol4rLun4r/bear-budgets/commit/03ad049e477299728d9deab80b93fcdf17d19b98))

## [2.0.2](https://github.com/Pol4rLun4r/bear-budgets/compare/v2.0.1...v2.0.2) (2026-07-28)


### Bug Fixes

* **item-form:** preservar escopo do orçamento ao editar itens ([a141b90](https://github.com/Pol4rLun4r/bear-budgets/commit/a141b90d2e7c25440e5fd16a0d50535974592312))

## [2.0.1](https://github.com/Pol4rLun4r/bear-budgets/compare/v2.0.0...v2.0.1) (2026-07-27)


### Bug Fixes

* **ui:** restore budget item version table after budget form refactor ([f453bf9](https://github.com/Pol4rLun4r/bear-budgets/commit/f453bf95ed53c3f4c45a261ee975155a1b40a0d1))

# [2.0.0](https://github.com/Pol4rLun4r/bear-budgets/compare/v1.0.0...v2.0.0) (2026-07-27)


### Documentation

* **project:** revamp README and prepare v2.0 release ([8a9b9ba](https://github.com/Pol4rLun4r/bear-budgets/commit/8a9b9ba132b5372ea4f707d45983978ef536d4f6))


### Features

* **budgets:** improve budget listing and edit workflow ([ed60f05](https://github.com/Pol4rLun4r/bear-budgets/commit/ed60f05b413ac17e285903e605b986e658cae9d9))
* **item-form:** support ST percentage mode and simplify quotation flow ([491cabc](https://github.com/Pol4rLun4r/bear-budgets/commit/491cabc7a57e8d63a61ecabe8add2d9473efdac1))
* **item:** add description search service and validation rules ([3200726](https://github.com/Pol4rLun4r/bear-budgets/commit/32007268954e3684a8ebd79cdef45db92afaf3ae))
* **item:** add item reference search service ([1410199](https://github.com/Pol4rLun4r/bear-budgets/commit/1410199bbf6c90b8096d84f85e24fcc5c15d48dd))
* **item:** add reference links retrieval service ([fffd4a9](https://github.com/Pol4rLun4r/bear-budgets/commit/fffd4a9d195a78bf1171422d59fb04b55c259157))
* **item:** add service to retrieve all values by reference ([bdfad5a](https://github.com/Pol4rLun4r/bear-budgets/commit/bdfad5a11cf6baf50670f2209acc71b955117045))
* **item:** expose reference values and link repository ([7df7fe3](https://github.com/Pol4rLun4r/bear-budgets/commit/7df7fe34fe80c8762ac244ff602f4aa6800aecc8))
* **quotation:** add complete quotation retrieval service ([82cf4f2](https://github.com/Pol4rLun4r/bear-budgets/commit/82cf4f27ed20744c3d2f4f96ecb3f15516341dc8))
* **quotation:** add summary retrieval service ([8ce7d91](https://github.com/Pol4rLun4r/bear-budgets/commit/8ce7d91ce03f73324462e3db753b7e8943f2e514))
* **ui:** improve copy behavior for formatted values ([0cea698](https://github.com/Pol4rLun4r/bear-budgets/commit/0cea6986059b13fc4a5e0b6ee80d169835e931a7))


### BREAKING CHANGES

* **project:** customer data has been removed from quotations
Databases prior to version 2.0 no longer work

# 1.0.0 (2026-05-30)


### Features

- Criação de orçamento
    - Definir dados básico do cliente, como nome, documento e anotações
    - Anotar informações sobre aquele orçamento
    - Criar um item de referencia com: 
        > Links de referencia, Notas, NCM, Descrição, Código interno e Código de fabricante
    - Definir os valores daquele item:
        > Quantidade, Valor unit, Markup, IPI, ST, Frete de compra, Embarque e Valor extra
    - Editar item durante a criação do orçamento
    - Usar um item já "cadastrado" durante a adição de um item ao orçamento
    - Reordenar ordem dos itens
    - Puxar dados de um cliente já cadastrado, baseado no documento
- Visualizar todos os orçamentos criados
- Visualizar/Buscar todos os items "cadastrados" e seus valores
- Alterar entre tema claro e escuro
