<?php
namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Inquiry;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\Request;

class AdminInquiryController extends Controller
{
    /** @return LengthAwarePaginator<int, Inquiry> */
    public function index(): LengthAwarePaginator
    {
        return Inquiry::with('car:id,slug,model,year')->latest()->paginate(25);
    }

    public function update(Request $request, Inquiry $inquiry): Inquiry
    {
        $inquiry->status = $request->validate(['status' => ['required', 'in:new,answered,closed']])['status'];
        $inquiry->save();

        return $inquiry;
    }
}
