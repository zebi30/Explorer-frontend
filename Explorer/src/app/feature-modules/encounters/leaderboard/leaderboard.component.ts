// src/app/feature-modules/encounters/leaderboard/leaderboard.component.ts

import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { LeaderboardService } from '../leaderboard.service';
import { LeaderboardEntry, PagedResult } from '../model/leaderboard-entry.model';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'xp-leaderboard',
  templateUrl: './leaderboard.component.html',
  styleUrls: ['./leaderboard.component.css']
})
export class LeaderboardComponent implements OnInit {

  // Leaderboard data
  leaderboardEntries: LeaderboardEntry[] = [];
  myStats: LeaderboardEntry | null = null;
  
  // Pagination
  currentPage = 1;
  pageSize = 20;
  totalCount = 0;
  
  // Filters
  selectedFilter: string | null = null;
  timeFilters = [
    { value: null, label: 'All Time' },
    { value: 'day', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' }
  ];

  // Active tab
  activeTab: 'all' | 'me' = 'all';
  
  // Loading states
  isLoading = false;
  isLoadingMyStats = false;
  errorMessage: string | null = null;

  constructor(
    private leaderboardService: LeaderboardService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadLeaderboard();
    this.loadMyStats();
    
    // Initialize leaderboard in background
    this.leaderboardService.initializeLeaderboard().subscribe({
      next: () => console.log('✅ Leaderboard initialized'),
      error: (error) => console.error('Error initializing:', error)
    });
    
    // Refresh leaderboard when navigating to this page
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        if (this.router.url.includes('leaderboard')) {
          console.log('🔄 Refreshing leaderboard after navigation');
          this.refresh();
        }
      });
  }

  /**
   * Load leaderboard data
   */
  loadLeaderboard(): void {
    this.isLoading = true;
    this.errorMessage = null;

    this.leaderboardService.getTouristLeaderboard(this.currentPage, this.pageSize, this.selectedFilter)
      .subscribe({
        next: (result: PagedResult<LeaderboardEntry>) => {
          this.leaderboardEntries = result.results;
          this.totalCount = result.totalCount;
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading leaderboard:', error);
          this.errorMessage = 'Failed to load leaderboard. Please try again.';
          this.isLoading = false;
        }
      });
  }

  /**
   * Load current user's stats
   */
  loadMyStats(): void {
    this.isLoadingMyStats = true;

    this.leaderboardService.getMyStats()
      .subscribe({
        next: (stats: LeaderboardEntry) => {
          this.myStats = stats;
          this.isLoadingMyStats = false;
        },
        error: (error) => {
          console.error('Error loading my stats:', error);
          this.isLoadingMyStats = false;
        }
      });
  }

  /**
   * Change time filter
   */
  onFilterChange(filter: string | null): void {
    this.selectedFilter = filter;
    this.currentPage = 1; // Reset to first page
    this.loadLeaderboard();
  }

  /**
   * Change page
   */
  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadLeaderboard();
  }

  /**
   * Switch between tabs
   */
  onTabChange(index: number): void {
  this.activeTab = index === 0 ? 'all' : 'me';
}


  /**
   * Get total pages
   */
  get totalPages(): number {
    return Math.ceil(this.totalCount / this.pageSize);
  }

  /**
   * Get rank suffix (1st, 2nd, 3rd, 4th...)
   */
  getRankSuffix(rank: number): string {
    if (rank === 1) return 'st';
    if (rank === 2) return 'nd';
    if (rank === 3) return 'rd';
    return 'th';
  }

  /**
   * Get medal icon for top 3
   */
  getMedalIcon(rank: number): string {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return '';
  }

  /**
   * Get rank class for styling
   */
  getRankClass(rank: number): string {
    if (rank === 1) return 'rank-gold';
    if (rank === 2) return 'rank-silver';
    if (rank === 3) return 'rank-bronze';
    return '';
  }

  /**
   * Check if entry is current user
   */
  isCurrentUser(userId: number): boolean {
    return this.myStats?.userId === userId;
  }

  /**
   * Refresh leaderboard
   */
  refresh(): void {
    this.loadLeaderboard();
    this.loadMyStats();
  }
}