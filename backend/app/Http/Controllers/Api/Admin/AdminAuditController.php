<?php
namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class AdminAuditController extends Controller
{
    /** @return LengthAwarePaginator<int, AuditLog> */
    public function index(): LengthAwarePaginator
    {
        return AuditLog::latest('id')->paginate(50);
    }
}
