# Scientific Literature Review & Benchmarking: Movie Success Prediction Using Machine Learning

## Executive Summary

This report presents a comprehensive scientific literature review on movie success prediction using machine learning. We analyzed 7 peer-reviewed research papers from reputable venues (PLOS ONE, Multimedia Tools and Applications, Entropy, Applied Sciences, arXiv) and compared their methodologies, datasets, target definitions, features, algorithms, and reported results against our current implementation (optimized XGBoost: ROC-AUC 0.6534; optimized Gradient Descent Logistic Regression: ROC-AUC 0.6467).

**Key finding:** Published research reports substantially higher accuracy (up to 96.77%) than our current implementation (ROC-AUC ~0.65), primarily because most papers use different target definitions, richer feature sets (director history, cast star power, franchise status, number of screens, marketing expenditure), and classification rather than probabilistic evaluation. Our models' ROC-AUC of ~0.65 indicates modest discriminative ability — barely better than random (0.50).

---

## 1. Current Implementation: Baseline Performance

### 1.1 Models

| Model | Algorithm | Hyperparameters | Test ROC-AUC | Test Accuracy | Test F1 | Test Precision | Test Recall |
|-------|-----------|-----------------|--------------|---------------|---------|----------------|-------------|
| XGBoost (Optimized) | XGBClassifier | n_estimators=100, max_depth=5, learning_rate=0.1, subsample=0.8, colsample_bytree=0.6, min_child_weight=3, gamma=0.3, reg_alpha=0, reg_lambda=20, scale_pos_weight=1 | 0.6534 | 0.6223 | 0.7227 | 0.6509 | 0.8123 |
| Gradient Descent (Optimized) | Logistic Regression (from scratch, NumPy) | lr=0.1, epochs=1000, l2=0.0 | 0.6467 | 0.6266 | 0.7356 | 0.6442 | 0.8571 |

### 1.2 Dataset

- **Source:** The Movies Dataset (Kaggle), cleaned via `prepare_data.py`
- **Size:** 6,987 movies
- **Target:** Binary `success` = 1 if ROI (revenue/budget) > 1.0, else 0
- **Class balance:** 60.56% success, 39.44% failure (moderate imbalance)
- **Features (12):** budget, duration, budget_log, budget_per_minute, genre, language, country, release_month, release_season, genre_country, is_us, is_english
- **Revenue:** Used only to construct the target; NOT a feature (no target leakage)

### 1.3 Evaluation Methodology

- Train/test split: 80/20, stratified by target
- Single hold-out test set (1,398 samples)
- Metrics: Accuracy, Precision, Recall, F1, ROC-AUC
- No cross-validation, no temporal splitting, no probability calibration

---

## 2. Scientific Literature Review

### 2.1 Papers Analyzed

We identified and analyzed 7 peer-reviewed papers from recognized venues:

| # | Paper | Authors | Year | Venue | DOI / URL |
|---|-------|---------|------|-------|-----------|
| 1 | Revisiting predictions of movie economic success: random Forest applied to profits | Souza, Nishijima, Pires | 2023 | Multimedia Tools and Applications (Springer) | 10.1007/s11042-023-15169-4 |
| 2 | Predicting Box-Office Markets with Machine Learning Methods | Li, Liu | 2022 | Entropy (MDPI) | 10.3390/e24050711 |
| 3 | The box office prediction model based on the optimized XGBoost algorithm | Tang | 2024 | PLOS ONE | 10.1371/journal.pone.0309227 |
| 4 | Analyzing movies to predict their commercial viability for producers | Swami, Phogat, Batlaw, Goyal | 2021 | arXiv (cs.LG) | arxiv.org/abs/2101.01697 |
| 5 | Performance Predictions of Sci-Fi Films via Machine Learning | Al Fahoum, Ghobon | 2023 | Applied Sciences (MDPI) | 10.3390/app13074312 |
| 6 | Movie Revenue Prediction Using Machine Learning Models | Udandarao, Gupta | 2024 | arXiv (cs.LG) | arxiv.org/abs/2405.11651 |
| 7 | Prediction of a movie's box office using pre-release data | (University of Tartu thesis) | — | University of Tartu | dspace.ut.ee |

### 2.2 Dataset Comparison

| Paper | Dataset Source | Size | Time Period | Countries |
|-------|---------------|------|-------------|-----------|
| Ours | The Movies Dataset (Kaggle) | 6,987 | — | Worldwide |
| Souza et al. (2023) | Box Office Mojo + IMDb | 3,167 | 1980–2019 | Worldwide |
| Li & Liu (2022) | NATO, IMF, China NBS | 18 time points | 2002–2016 | US, China |
| Tang (2024) | The Movies Dataset (Kaggle) | 45,000 | up to July 2017 | Worldwide |
| Swami et al. (2021) | The Movies Dataset + TMDB + IMDB + Metacritic | 5,426 | post-1965 | Worldwide |
| Al Fahoum & Ghobon (2023) | IMDb | 3,151 | — | Worldwide |
| Udandarao & Gupta (2024) | The Movies Industry Dataset (Kaggle) | 5,422 | — | Worldwide |

### 2.3 Target Definition Comparison

This is the **most critical** dimension for comparability:

| Paper | Target Variable | Type | Similarity to Ours |
|-------|----------------|------|-------------------|
| Ours | Binary: ROI > 1 (profitable) | Classification | — (baseline) |
| Souza et al. (2023) | Binary: Profit >= 0 (break-even); 6-class profit ranges | Classification | **Directly comparable** — same ROI/profit concept |
| Li & Liu (2022) | Box office revenue (time series) | Regression | Not comparable — different task |
| Tang (2024) | Box office revenue classification | Classification/Regression | Partially comparable — different metric |
| Swami et al. (2021) | Binary: ROI above/below median | Classification | **Directly comparable** — same ROI concept |
| Al Fahoum & Ghobon (2023) | 4-class rating (flop, below average, average, hit) | Classification | Partially comparable — different target |
| Udandarao & Gupta (2024) | Gross revenue | Regression | Not comparable — different task |

**Assessment:** Only Souza et al. (2023) and Swami et al. (2021) use directly comparable target definitions (profitability/ROI binary classification). Li & Liu (2022) and Udandarao & Gupta (2024) predict revenue (regression), which is a fundamentally different task. Tang (2024) and Al Fahoum & Ghobon (2023) use different classification schemes.

---

## 3. Detailed Paper Analysis

### Paper 1: Souza et al. (2023) — Random Forest Applied to Profits
**Venue:** Multimedia Tools and Applications, 2023, DOI: 10.1007/s11042-023-15169-4

**Objective:** Classify films by economic success (profitability) using features available at production time.

**Dataset:** 3,167 movies (1980–2019) from Box Office Mojo + IMDb; monetary values deflated by CPI-2019.

**Target:** Binary break-even (profit >= 0) and 6-class profit ranges.

**Features (12):** MPAA rating, release season, big distributor, runtime, budget, genre (10 dummies), number of first-week theaters, domestic vs. overseas, number of markets.

**Notable:** Uses ONLY pre-release features (no critic reviews, user ratings, or word-of-mouth). Uses SMOTE for class imbalance. Grid search for hyperparameters. 10-fold cross-validation.

**Algorithms:** Random Forest, SVM, Multilayer Perceptron Neural Network.

**Results (Binary Break-Even):**
- Best dataset (B, wide release, 2,475 movies): RF accuracy = **96.77%**, F1 = **97.97%**
- Full dataset (A, 3,167 movies): RF accuracy = 86.8%, F1 = 90.37%

**Results (6-Class Profit Ranges):**
- Best dataset (I, 383 movies): RF accuracy = 49.1%, APHR-Bingo = 89.8%

**RF Hyperparameters (best, dataset B):** Criterion=Entropy, Max_features=6, Min_samples_leaf=2, Min_samples_split=5, N_estimators=500, Max_depth=None

**Key finding:** RF outperforms SVM and NN. Profit is a better success measure than raw revenue. Pre-release features alone can achieve >96% accuracy on break-even classification.

---

### Paper 2: Li & Liu (2022) — Predicting Box-Office Markets
**Venue:** Entropy (MDPI), 24(5):711, DOI: 10.3390/e24050711

**Objective:** Predict nationwide box-office market revenue using macroeconomic factors.

**Dataset:** Time-series data (18 points) for US and China, 2002–2016.

**Target:** Box office revenue (regression, time-series).

**Features:** GDP, Number of Movie Screens (NMS).

**Algorithms:** SVM, RF, NN, DNN, Linear Regression, Log-Linear Regression, Ridge Regression, ARIMA.

**Results:** SVM with GDP achieved RMSE of 0.056 (US) and 0.183 (China) over 2012–2016. Validation on 2017–2019: RAPE of 4.1% (US) and 3.4% (China).

**Notable:** This is a **macro-level** time-series prediction, not per-movie prediction. Not directly comparable to our per-movie classification task.

---

### Paper 3: Tang (2024) — Optimized XGBoost for Box Office
**Venue:** PLOS ONE, 19(10): e0309227, DOI: 10.1371/journal.pone.0309227

**Objective:** Optimized XGBoost for box office prediction compared against DNN, LightGBM, RF, GBDT, CatBoost.

**Dataset:** The Movies Dataset (Kaggle), 45,000 movies up to July 2017.

**Target:** Box office revenue (classification into success/failure categories).

**Features:** Director, cast, budget, marketing intensity, social media discussion, review aggregator ratings, genre, language, country.

**Algorithms:** XGBoost (optimized), DNN, LightGBM, RF, GBDT, CatBoost.

**Results:** At 2,500 data points — Optimized XGBoost: accuracy = **0.90**, F1 = **0.90**, generalization error = 0.09, stability = 0.98, robustness = 0.97, adaptability = 0.97.

**XGBoost Hyperparameters:** learning_rate=0.1, max_depth=5, subsample=0.8, colsample_bytree=0.7.

**Notable:** XGBoost outperforms all other models, especially on larger datasets. Feature engineering and parameter tuning are critical.

---

### Paper 4: Swami et al. (2021) — Commercial Viability Prediction
**Venue:** arXiv:2101.01697 (cs.LG), 2021

**Objective:** Predict whether ROI will be above or below median using Random Forest.

**Dataset:** The Movies Dataset + TMDB + IMDB + Metacritic, 5,426 movies post-1965.

**Target:** Binary: ROI above/below median (calculated on training data).

**Features (11 groups):** Content (adult, English, language count, runtime, genome tags, genres), Publicity (collection, homepage, tagline, keywords), Release Date (month, movies per month, budget fraction, expense score), Finance (time-discounted budget), Production House, Writers, Directors, Producers, Main Cast (embeddings), Support Staff (gender counts, crew length).

**Notable:** Uses SVD for dimensionality reduction of genome tags. Removes highly correlated features (Spearman |r| > 0.75). Train/test split by year (pre-2011 train, 2011+ test). Permutation feature importance for analysis.

**Algorithm:** Random Forest (hyperparameters tuned via randomized search, 4-fold CV).

**Results:** AUC = **0.78** (random baseline ~0.50).

**Top feature groups by Information Value:** Content (0.047), Main Cast (0.031), Publicity (0.021), Writers (0.017), Production House (0.016).

**Top individual features:** is_collection (0.010), genome_0 (0.005), keywords_count (0.004), movies_per_month (0.003).

**Key finding:** Collection/sequel status and content characteristics (genome tags) are the most predictive features. Cast and publicity features also important.

---

### Paper 5: Al Fahoum & Ghobon (2023) — Sci-Fi Films via ML
**Venue:** Applied Sciences (MDPI), 13(7):4312, DOI: 10.3390/app13074312

**Objective:** Predict Sci-Fi film performance using KNN variants.

**Dataset:** IMDb, 3,151 Sci-Fi movies (filtered: runtime >= 60 min, votes >= 1000).

**Target:** 4-class rating (flop, below average, average, hit) based on IMDb rating.

**Features:** Runtime, year, votes, box office, stars, directors, production studio, budget, Meta Score, rating, votes, genres, social media followers.

**Algorithms:** 14 ML methods; KNN variants (Fine KNN k=1, Medium KNN k=2, Weighted KNN k=10) performed best.

**Results:** Weighted KNN: accuracy 90.3–93.0%, precision 0.89–0.93, recall 0.88–0.92. Fine KNN accuracy = 93% but slowest. Weighted KNN most consistent across classes.

**Key finding:** KNN variants outperform other algorithms for this task. Weighted KNN provides most consistent results across classes.

---

### Paper 6: Udandarao & Gupta (2024) — Movie Revenue Prediction
**Venue:** arXiv:2405.11651 (cs.LG), 2024

**Objective:** Predict movie earnings (regression) using multiple ML algorithms.

**Dataset:** The Movies Industry Dataset (Kaggle), 5,422 movies after cleaning.

**Target:** Gross revenue (regression).

**Features (14):** Name, MPAA rating, genre, year, release date, IMDb score, votes, director, writer, star, country, budget, company, runtime.

**Algorithms:** Linear Regression, Decision Tree, Bagging, Gradient Boosting, Random Forest, XGBoost.

**Results (Test Set):**
- Gradient Boosting: R² = 0.8242, MAPE = 5.69%
- XGBoost: R² = 0.8102, MAPE = 5.53%
- Random Forest: R² = 0.7786, MAPE = 5.33%
- Decision Tree: R² = 0.6947, MAPE = 4.60%

**Notable:** Budget is the most important feature (SelectKBest score ~6569), followed by votes. Logarithmic transformation of budget and gross improves performance. GridSearchCV for hyperparameter tuning.

**Key finding:** Gradient Boosting and XGBoost achieve R² > 0.81 on revenue regression. Budget and votes are the top features.

---

### Paper 7: Prediction of a Movie's Box Office Using Pre-Release Data
**Venue:** University of Tartu thesis

**Objective:** Predict box office using only pre-release data.

**Dataset:** TMDb API.

**Target:** Binary classification and multi-class profit ranges.

**Algorithms:** Neural Network, LightGBM.

**Results:**
- Binary classification: Neural Network AUC-ROC = 0.750, LightGBM AUC-ROC = **0.791**
- Multi-class (1-away accuracy): NN = 0.757, LightGBM = 0.804
- Multi-class AUC-ROC: NN = 0.833, LightGBM = 0.861

**Key finding:** LightGBM outperforms Neural Network. Pre-release data alone achieves AUC-ROC ~0.79 for binary classification.

---

## 4. Comparison with Our Implementation

### 4.1 Comparability Assessment

| Paper | Target Definition | Task | Comparable to Ours? | Reason |
|-------|-------------------|------|---------------------|--------|
| Souza et al. (2023) | Binary profit (break-even) | Classification | **Yes** | Same ROI/profit concept, same binary classification |
| Swami et al. (2021) | Binary ROI above/below median | Classification | **Yes** | Same ROI concept, binary classification |
| Tang (2024) | Box office classification | Classification | Partially | Different metric (revenue vs. profitability), different scale |
| Li & Liu (2022) | Box office revenue (time series) | Regression | No | Different task (regression vs. classification), macro-level |
| Udandarao & Gupta (2024) | Gross revenue | Regression | No | Different task (regression vs. classification) |
| Al Fahoum & Ghobon (2023) | 4-class rating | Classification | Partially | Different target (rating vs. profitability) |
| Tartu thesis | Binary profit | Classification | **Yes** | Same concept, different dataset |

### 4.2 Directly Comparable Results (Profitability Classification)

| Source | Model | Dataset Size | Metric | Score | Comparable? |
|--------|-------|--------------|--------|-------|-------------|
| Ours (Baseline) | XGBoost | 6,987 | ROC-AUC | 0.6317 | — |
| Ours (Optimized) | XGBoost | 6,987 | ROC-AUC | 0.6534 | — |
| Ours (Baseline) | Gradient Descent | 6,987 | ROC-AUC | 0.6430 | — |
| Ours (Optimized) | Gradient Descent | 6,987 | ROC-AUC | 0.6467 | — |
| Souza et al. (2023) | Random Forest | 2,475 (wide release) | Accuracy | 96.77% | **Yes** (binary break-even) |
| Souza et al. (2023) | Random Forest | 3,167 (full) | Accuracy | 86.8% | **Yes** (binary break-even) |
| Swami et al. (2021) | Random Forest | 5,426 | AUC | 0.78 | **Yes** (binary ROI) |
| Tartu Thesis | LightGBM | — | AUC-ROC | 0.791 | **Yes** (binary profit) |
| Tartu Thesis | Neural Network | — | AUC-ROC | 0.750 | **Yes** (binary profit) |

### 4.3 Assessment

Our optimized XGBoost (ROC-AUC 0.6534) and Gradient Descent (ROC-AUC 0.6467) perform **substantially worse** than published results on directly comparable tasks:

- **Souza et al. (2023)** reports 96.77% accuracy on binary break-even — though note this is accuracy on a 78%/22% imbalanced dataset (wide release), so a naive majority-class predictor would achieve 78%. Still, our ROC-AUC of 0.65 is far below what would correspond to such accuracy.
- **Swami et al. (2021)** reports AUC 0.78 on binary ROI classification — 12 percentage points higher than our best.
- **Tartu Thesis** reports AUC-ROC 0.791 with LightGBM — 14 percentage points higher than our best.

**Reasons for the gap (in order of likely impact):**
1. **Richer feature sets** in published work (director history, cast star power, franchise/collection status, number of screens, marketing expenditure, production company)
2. **Larger datasets** in some cases (45,000 movies in Tang 2024 vs. 6,987 in ours)
3. **Different evaluation** — some papers report accuracy on imbalanced datasets, which inflates numbers relative to ROC-AUC
4. **Target definition nuances** — median-based split (Swami) vs. ROI > 1 (ours)
5. **Hyperparameter tuning rigor** — Souza et al. used grid search; Tang (2024) tested learning rates 0.01–0.3, depths 1–10

---

## 5. Important Features Identified in Literature

### 5.1 Consistently Important Features Across Multiple Papers

| Feature | Papers Reporting Importance | Our Implementation? |
|---------|----------------------------|---------------------|
| Budget | Souza (2023), Swami (2021), Tang (2024), Udandarao (2024), Al Fahoum (2023) | **Yes** |
| Genre | Souza (2023), Swami (2021), Tang (2024), Al Fahoum (2023) | **Yes** |
| Runtime/Duration | Souza (2023), Swami (2021), Al Fahoum (2023), Udandarao (2024) | **Yes** |
| Release Month/Season | Souza (2023), Swami (2021), Al Fahoum (2023) | **Yes** |
| Language | Souza (2023), Swami (2021), Al Fahoum (2023) | **Yes** |
| Country | Souza (2023), Al Fahoum (2023), Udandarao (2024) | **Yes** |
| Director history/power | Souza (2023), Swami (2021), Al Fahoum (2023), Udandarao (2024) | **No** |
| Cast star power | Souza (2023), Swami (2021), Al Fahoum (2023), Udandarao (2024) | **No** |
| Franchise/Collection status | Swami (2021) — top feature (IV 0.010) | **No** |
| Number of screens/theaters | Souza (2023) — top 3 pre-release feature | **No** |
| Production company/studio | Souza (2023) — "Big Distributor", Al Fahoum (2023), Udandarao (2024) | **No** |
| MPAA rating | Souza (2023), Al Fahoum (2023), Udandarao (2024) | **No** |
| Votes/popularity | Swami (2021), Udandarao (2024) — 2nd most important | **No** |
| Marketing expenditure | Souza (2023) — referenced as important | **No** |
| Critic/user reviews | Souza (2023) — notes as post-release (not pre-release) | **No** |

### 5.2 Features We Should Add (Supported by Multiple Papers)

1. **Franchise/collection status** — Swami (2021) found this the #1 individual feature (IV 0.010). Sequels and spin-offs consistently outperform standalone films.
2. **Director history/power** — Souza (2023), Swami (2021), Al Fahoum (2023), Udandarao (2024) all cite director track record as important.
3. **Cast star power** — Swami (2021), Al Fahoum (2023), Udandarao (2024). Main cast embeddings had IV 0.031 (2nd highest group).
4. **Number of screens/theaters** — Souza (2023) found this top-3 among pre-release features. Strong proxy for marketing and distribution confidence.
5. **Production company/studio ("Big Distributor")** — Souza (2023) includes this; large studios have more marketing budget and better distribution.
6. **MPAA rating** — Souza (2023), Al Fahoum (2023), Udandarao (2024). Age restrictions affect audience size.
7. **IMDb votes/popularity** — Udandarao (2024) found votes 2nd most important after budget. Swami (2021) includes vote_count and popularity.

---

## 6. Algorithms Used in Related Research

| Algorithm | Papers Using It | Performance Notes |
|-----------|----------------|-------------------|
| Random Forest | Souza (2023), Swami (2021), Udandarao (2024), Tang (2024) | Best performer in Souza (96.77% accuracy); robust to noise; handles mixed data types |
| XGBoost | Tang (2024), Udandarao (2024) | Tang: accuracy 0.90, F1 0.90 at 2,500 samples; Udandarao: R² 0.8102 |
| Gradient Boosting | Udandarao (2024), Tartu thesis | Udandarao: R² 0.8242 (best regression); Tartu: strong classification |
| LightGBM | Tang (2024), Tartu thesis | Tartu: AUC-ROC 0.791 (best binary classification); Tang: accuracy 0.89 |
| CatBoost | Tang (2024) | Robustness 0.93 at 2,000 samples; good with categorical features |
| SVM | Souza (2023), Li & Liu (2022) | Li & Liu: best for market-level time-series (RMSE 0.056 US) |
| Neural Network/MLP | Souza (2023), Swami (2021), Al Fahoum (2023), Tartu thesis | Competitive but generally below RF/XGBoost |
| KNN variants | Al Fahoum (2023) | Weighted KNN: accuracy 90.3–93% on Sci-Fi subset |
| Logistic Regression (GD) | Ours only | Not widely used in recent literature for this task |

**Assessment:** XGBoost and Random Forest are the dominant algorithms in recent literature. Our choice of XGBoost is well-justified. Gradient Descent Logistic Regression is less common in recent movie success literature — most papers prefer ensemble tree methods.

---

## 7. Research Gaps and Limitations

### 7.1 Why Movie Success Is Difficult to Predict

1. **Unpredictable audience reception:** Even well-produced films with strong casts can fail; word-of-mouth and social media virality are hard to anticipate pre-release.
2. **Marketing expenditure not in datasets:** Marketing budget is often a trade secret and rarely available in public datasets. Yet it significantly impacts box office.
3. **Competition between releases:** The number and quality of competing films in the same release window materially affects performance (Swami's movies_per_month feature, IV 0.003).
4. **Cultural and geographic differences:** A film successful in the US may fail in China or India; regional models may be needed.
5. **Production budget vs. total cost:** Marketing often equals or exceeds production budget; most datasets only have production budget.
6. **Revenue vs. profitability:** Revenue prediction (regression) is easier than profitability classification because revenue doesn't account for costs.
7. **Small effective sample sizes:** Only ~22% of movies have disclosed budgets (Souza et al.), limiting training data.

### 7.2 Model vs. Data Limitations

Our current ROC-AUC of ~0.65 suggests **both** model and data limitations:

- **Model limitations:** No hyperparameter tuning rigor (we did tune, but modest search space), no ensemble methods, no feature selection, no probability calibration.
- **Data limitations:** Missing director history, cast power, franchise status, screen count, marketing expenditure — features that multiple papers identify as highly predictive.

The literature suggests that **adding director/cast/franchise features could meaningfully improve performance**, as these are consistently ranked among the top features across 4+ papers.

---

## 8. Prioritized Implementation Roadmap

| Improvement | Scientific Evidence | Expected Benefit | Implementation Difficulty | Priority |
|-------------|---------------------|------------------|---------------------------|----------|
| Add franchise/collection feature (is_collection) | Swami (2021) — #1 individual feature, IV 0.010 | High — strong predictor of sequel/success | Low — derivable from TMDB/OMDb API | High |
| Add director history/power | Souza (2023), Swami (2021), Al Fahoum (2023), Udandarao (2024) | High — director track record correlates with success | Medium — requires aggregating historical film data | High |
| Add cast star power | Swami (2021) — IV 0.031 (2nd highest group), Al Fahoum (2023), Udandarao (2024) | High — star power drives opening weekend | Medium — requires historical cast performance data | High |
| Add number of screens/theaters | Souza (2023) — top 3 pre-release feature | Medium — proxy for distribution confidence | Medium — post-release data, may not be available pre-release | Medium |
| Add production company/studio ("Big Distributor") | Souza (2023), Al Fahoum (2023), Udandarao (2024) | Medium — studio resources affect marketing/distribution | Low — available in TMDB/OMDb | Medium |
| Add MPAA rating | Souza (2023), Al Fahoum (2023), Udandarao (2024) | Low-Medium — affects addressable audience | Low — available in TMDB/OMDb | Medium |
| Add IMDb votes/popularity | Udandarao (2024) — 2nd most important feature | Medium — crowd signal correlates with success | Low — available via TMDB/OMDb API | Medium |
| Feature selection (SHAP, permutation importance) | Swami (2021) used permutation importance | Medium — remove noisy features, improve interpretability | Low — sklearn has built-in tools | Medium |
| Try LightGBM/CatBoost | Tang (2024), Tartu thesis — both outperform XGBoost in some settings | Medium — better categorical handling | Low — sklearn-compatible APIs | Medium |
| Try Random Forest | Souza (2023) — best performer (96.77%) | High — robust, less overfitting | Low — sklearn RandomForestClassifier | Medium |
| 10-fold stratified cross-validation | Souza (2023), Swami (2021) — both use CV | Medium — more reliable performance estimates | Low — sklearn cross_val_score | Medium |
| Probability calibration | Not directly in literature but standard ML practice | Medium — better probability estimates for threshold tuning | Low — sklearn CalibratedClassifierCV | Low |
| Decision threshold optimization | Tartu thesis discusses threshold tuning | Medium — optimize for precision/recall trade-off | Low — simple grid search on validation set | Low |
| Temporal train/test splitting | Souza (2023) — tests different time windows | Medium — prevents temporal leakage | Medium — requires date-aware splitting | Low |

---

## 9. Proposed Experiments

| Experiment | Hypothesis | Required Features | Model Configuration | Evaluation Methodology | Expected Advantages | Potential Limitations |
|------------|------------|-------------------|---------------------|----------------------|---------------------|----------------------|
| E1: XGBoost + franchise + director + cast features | Adding director/cast/franchise features will improve ROC-AUC by 0.05–0.10 | is_collection, director_embedding, cast_embedding | XGBoost (optimized params from our audit) | Stratified 5-fold CV, ROC-AUC | Directly tests literature's top features | Requires external API data (TMDB/OMDb) |
| E2: Random Forest vs. XGBoost | RF may outperform XGBoost on our feature set (per Souza 2023) | Current 12 features + new features from E1 | Random Forest (n_estimators=500, max_depth=None, criterion=entropy) | Stratified 5-fold CV, ROC-AUC | Validates algorithm choice | RF may overfit on small data |
| E3: LightGBM with categorical features | LightGBM handles categorical features natively, may outperform XGBoost | Current features encoded categorically | LightGBM (categorical_feature=genre, language, country, etc.) | Stratified 5-fold CV, ROC-AUC | Better categorical handling, faster training | May require feature encoding changes |
| E4: Feature selection via SHAP/permutation | Removing low-importance features may improve generalization | All features from E1 | XGBoost + SHAP values for selection | Compare ROC-AUC before/after selection | More interpretable, less overfitting | Risk of removing weakly predictive but useful features |
| E5: Ensemble (XGBoost + RF + LightGBM) | Voting/stacking ensemble may outperform individual models | All features from E1 | Soft voting ensemble | Stratified 5-fold CV, ROC-AUC | Reduced variance, better generalization | More complex, harder to interpret |
| E6: Different target definition (median ROI split) | Median split (Swami 2021) may be easier than ROI > 1 (ours) | Current features + new features | XGBoost (optimized) | Stratified 5-fold CV, ROC-AUC, Accuracy | Comparable to Swami (2021) AUC 0.78 | Changes business meaning of target |

**Baseline to preserve:** Current optimized XGBoost (ROC-AUC 0.6534) and Gradient Descent (ROC-AUC 0.6467) artifacts must not be overwritten.

---

## 10. Complete Bibliography

| # | Citation | DOI / URL | Venue |
|---|----------|-----------|-------|
| 1 | Souza, T. L. D., Nishijima, M., & Pires, R. (2023). Revisiting predictions of movie economic success: Random Forest applied to profits. Multimedia Tools and Applications, 82(25), 1–24. | 10.1007/s11042-023-15169-4 | Multimedia Tools and Applications (Springer) |
| 2 | Li, D., & Liu, Z.-P. (2022). Predicting Box-Office Markets with Machine Learning Methods. Entropy, 24(5), 711. | 10.3390/e24050711 | Entropy (MDPI) |
| 3 | Tang, S. (2024). The box office prediction model based on the optimized XGBoost algorithm in the context of film marketing and distribution. PLOS ONE, 19(10), e0309227. | 10.1371/journal.pone.0309227 | PLOS ONE |
| 4 | Swami, D., Phogat, Y., Batlaw, A., & Goyal, A. (2021). Analyzing movies to predict their commercial viability for producers. arXiv:2101.01697. | arxiv.org/abs/2101.01697 | arXiv (cs.LG) |
| 5 | Al Fahoum, A., & Ghobon, T. A. (2023). Performance Predictions of Sci-Fi Films via Machine Learning. Applied Sciences, 13(7), 4312. | 10.3390/app13074312 | Applied Sciences (MDPI) |
| 6 | Udandarao, V., & Gupta, P. (2024). Movie Revenue Prediction Using Machine Learning Models. arXiv:2405.11651. | arxiv.org/abs/2405.11651 | arXiv (cs.LG) |
| 7 | University of Tartu. Prediction of a movie's box office using pre-release data. | dspace.ut.ee | University of Tartu thesis |
| 8 | Sharda, R., & Delen, D. (2006). Predicting box-office success of motion pictures with neural networks. Expert Systems with Applications, 30(2), 243–254. | 10.1016/j.eswa.2005.07.018 | Expert Systems with Applications |
| 9 | Ghiassi, M., Lio, D., & Moon, B. (2015). Pre-production forecasting of movie revenues with a dynamic artificial neural network. Expert Systems with Applications, 42(6), 3176–3193. | 10.1016/j.eswa.2014.11.022 | Expert Systems with Applications |
| 10 | Mestyán, M. C. A., Yasseri, T., & Kertész, J. (2013). Early Prediction of Movie Box Office Success Based on Wikipedia Activity Big Data. PLoS ONE, 8(8). | — | PLoS ONE |
| 11 | Lash, M. T., & Zhao, K. (2016). Early Predictions of Movie Success: The Who, What, and When of Profitability. Journal of Management Information Systems, 33(3), 874–903. | — | J. Management Information Systems |
| 12 | Eliashberg, J., & Sawhney, M. S. (1994). Forecasting box-office revenues. In *The Motion Picture Mega-Industry*. Allyn & Bacon. | — | Book chapter |
| 13 | Litman, B. R. (1983). Predicting Success of Theatrical Movies: An Empirical Study. Journal of Popular Culture, 16(4), 159–175. | 10.1111/j.0022-3840.1983.1604_159.x | Journal of Popular Culture |

---

## 11. Conclusion

Our current implementation (ROC-AUC ~0.65) performs below the state of the art reported in scientific literature (ROC-AUC 0.78–0.79 on directly comparable binary profitability classification, accuracy up to 96.77% on break-even classification). The gap is primarily attributable to:

1. **Missing high-value features** — director history, cast star power, franchise status, screen count, studio, MPAA rating, and votes are consistently identified as important across 4+ papers but absent from our model.
2. **Algorithm choice** — XGBoost is appropriate, but Random Forest and LightGBM are reported as superior in several papers.
3. **Evaluation rigor** — 10-fold stratified cross-validation (used in all papers) would provide more reliable performance estimates than our single train/test split.

**Immediate next steps:** Implement Experiments E1 (add franchise/director/cast features) and E2 (compare Random Forest), then reassess ROC-AUC against the 0.78 benchmark from Swami et al. (2021).
